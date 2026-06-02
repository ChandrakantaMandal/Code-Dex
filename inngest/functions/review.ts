import { inngest } from "../client";
import {
  getPullRequestDiff,
  postReviewComment,
} from "@/module/github/lib/github";
import { retrieveContext } from "@/module/ai/lib/rag";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";
import prisma from "@/lib/db";

export const generateReview = inngest.createFunction(
  {
    id: "generate-review",
    concurrency: 5,
    triggers: [{ name: "pr.review.requested", event: "pr.review.requested" }],
  },
  async ({ event, step }) => {
    const { owner, repo, prNumber, userId } = event.data;

    const { diff, title, description, token } = await step.run(
      "fetch-pr-data",
      async () => {
        const account = await prisma.account.findFirst({
          where: {
            userId: userId,
            providerId: "github",
          },
        });

        if (!account?.accessToken) {
          throw new Error("No GitHub access token found");
        }

        const data = await getPullRequestDiff(
          account.accessToken,
          owner,
          repo,
          prNumber,
        );
        return { ...data, token: account.accessToken };
      },
    );

    const context = await step.run("retrieve-context", async () => {
      const query = `${title}\n${description}`;

      return await retrieveContext(query, `${owner}/${repo}`);
    });

    const review = await step.run("generate-ai-review", async () => {
      const prompt = `You are a senior staff-level software engineer and expert code reviewer. Analyze the following pull request and provide a deep, precise, and constructive review.

PR Title: ${title}
PR Description: ${description || "No description provided"}

Context from Codebase:
${context.join("\n\n")}

Code Changes:
\`\`\`diff
${diff}
\`\`\`

Please follow this STRICT structure in markdown:

1. **Walkthrough**:
- Explain changes file-by-file.
- Focus on important logic, not trivial formatting.
- Infer intent behind changes where possible.

2. **Sequence Diagram**:
- Only include if applicable, otherwise write: Not applicable
- Use \`\`\`mermaid block
- Keep it SIMPLE and VALID
- Avoid special characters in labels (no quotes, braces, parentheses)

3. **Summary**:
- 3–5 bullet points summarizing the PR.

4. **Strengths**:
- Highlight what is well designed or implemented.
- Mention readability, performance, or good patterns.

5. **Issues**:
- Bugs or logical errors
- Security concerns
- Edge cases not handled
- Performance problems
- Code smells or anti-patterns
- Be specific and reference code where possible.

6. **Suggestions**:
- Provide actionable improvements.
- Include small code snippets if helpful.
- Prefer practical fixes over theoretical advice.

7. **Typos & Naming Issues**:
- Identify spelling mistakes in variables, functions, comments, and documentation.
- Point out unclear or inconsistent naming.
- Suggest better, more meaningful names where needed.

8. **Poem**:
- Write a short (4–8 lines) creative poem summarizing the PR.

Rules:
- Be concise but insightful.
- Do NOT repeat the diff unnecessarily.
- Do NOT hallucinate missing context.
- If context is insufficient, explicitly say so.
- Avoid generic statements like "code looks good".
- Focus on real engineering value.

Format your response in markdown.`;

      const { text } = await generateText({
        model: google("gemini-2.5-flash"),
        prompt,
      });

      return text;
    });

    await step.run("post-comment", async () => {
      await postReviewComment(token, owner, repo, prNumber, review);
    });

    await step.run("save-review", async () => {
      const repository = await prisma.repository.findFirst({
        where: {
          owner,
          name: repo,
        },
      });

      if (repository) {
        await prisma.review.create({
          data: {
            repositroyId: repository.id,
            prNumber,
            prTitle: title,
            prUrl: `https://github.com/${owner}/${repo}/pull/${prNumber}`,
            review,
            status: "completed",
          },
        });
      }
    });
    return { success: true };
  },
);
