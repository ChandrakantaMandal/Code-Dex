# Code-Dex

> AI-powered code reviews for your GitHub pull requests — automatic, contextual, and deeply insightful.

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=next.js&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img alt="Prisma" src="https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white" />
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" />
  <img alt="Gemini" src="https://img.shields.io/badge/Gemini-8E75B2?style=for-the-badge&logo=google&logoColor=white" />
  <img alt="Pinecone" src="https://img.shields.io/badge/Pinecone-000000?style=for-the-badge&logo=pinecone&logoColor=white" />
  <img alt="Tailwind" src="https://img.shields.io/badge/Tailwind-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" />
</p>

---

## Overview

Code-Dex connects to your GitHub repositories, listens for pull request events via webhooks, and posts **AI-generated code reviews** directly on your PRs. It uses **Retrieval-Augmented Generation (RAG)** — your codebase is embedded into Pinecone so the AI has relevant context when reviewing changes.

Whether you're a solo developer wanting a second pair of eyes or a team automating PR feedback, Code-Dex fits into your existing GitHub workflow with zero manual setup per PR.

---

## Features

- **AI Reviews** — Structured reviews via Google Gemini 2.5 Flash: walkthrough, issues, suggestions, and more. Posted automatically on PR open or sync.
- **RAG Context** — Codebase is indexed into Pinecone vectors. Relevant snippets are retrieved per PR so reviews understand your project's patterns.
- **GitHub Integration** — Browse, search, and connect repos via OAuth. Webhooks created automatically.
- **Dashboard & Analytics** — Contribution calendar, monthly activity charts, stats for repos/commits/PRs/reviews from GitHub APIs.
- **Subscription Tiers** — Free (5 repos, 5 reviews/repo) and Pro ($10/month, unlimited) via Polar.sh with customer portal.
- **Review History** — Browse past reviews with status badges and direct PR links.
- **Theme Support** — Light/dark mode with system preference detection.

---

## Tech Stack

| Category | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org/) (App Router, React 19, Server Components) |
| Language | [TypeScript](https://www.typescriptlang.org/) |
| Styling | [Tailwind CSS v4](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/) |
| Database | [PostgreSQL](https://www.postgresql.org/) via [Neon](https://neon.tech/) + [Prisma](https://www.prisma.io/) |
| Auth | [better-auth](https://www.better-auth.com/) (GitHub OAuth) |
| AI | [Vercel AI SDK](https://sdk.vercel.ai/) + [Google Gemini 2.5 Flash](https://ai.google.dev/) |
| Vector DB | [Pinecone](https://www.pinecone.io/) (768-dim embeddings via Gemini `text-embedding-004`) |
| Payments | [Polar.sh](https://www.polar.sh/) |
| Background Jobs | [Inngest](https://www.inngest.com/) |
| GitHub API | [Octokit](https://github.com/octokit/octokit.js) |
| State | [TanStack React Query](https://tanstack.com/query/latest), [Jotai](https://jotai.org/) |

---

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL database
- Accounts: GitHub OAuth App, Pinecone, Google AI, Polar.sh, Inngest

### Environment Variables

```env
DATABASE_URL=postgresql://...
BETTER_AUTH_SECRET=your-secret
BETTER_AUTH_URL=http://localhost:3000
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
NEXT_PUBLIC_BASE_URL=http://localhost:3000
PINECONE_DB_API_KEY=your-pinecone-api-key
GOOGLE_GENERATIVE_AI_API_KEY=your-google-ai-key
POLAR_ACCESS_TOKEN=your-polar-token
POLAR_SUCCESS_URL=http://localhost:3000/dashboard/subscriptions?success=true
POLAR_WEBHOOK_SECRET=your-polar-webhook-secret
INNGEST_EVENT_KEY=your-inngest-event-key
INNGEST_SIGNING_KEY=your-inngest-signing-key
```

### Install & Run

```bash
git clone https://github.com/ChandrakantaManda/code-dex.git
cd code-dex
npm install
npx prisma generate
npx prisma db push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For webhook testing, use ngrok:
```bash
ngrok http 3000
# Set NEXT_PUBLIC_BASE_URL to your ngrok URL
```

---

## Architecture

```
GitHub                              Code-Dex
  │                                    │
  │  PR opened / synchronize           │
  │──────────────────────────────────► │
  │                              ┌─────┴──────┐
  │                              │  Webhook   │
  │                              │  Handler   │
  │                              └─────┬──────┘
  │                                    │
  │                              ┌─────┴──────────┐
  │                              │  Inngest Queue │
  │                              │  generate-review│
  │                              └─────┬──────────┘
  │                                    │
  │  1. Fetch PR diff                  │
  │◄───────────────────────────────────│
  │  2. Post review comment            │
  │◄───────────────────────────────────│
  │                                    │
  │                              ┌─────┴──────────┐
  │                              │  Gemini AI     │
  │                              │  + Pinecone    │
  │                              └────────────────┘
GitHub  
  
```

1. **Connect** — User connects a repo; a `pull_request` webhook is created on GitHub.
2. **Index** — Background job reads the codebase, generates embeddings, and upserts to Pinecone.
3. **Review** — PR opened/synced triggers the webhook → `reviewPullRequest` queues an Inngest job.
4. **Generate** — Inngest fetches the diff, retrieves context from Pinecone (RAG), generates review via Gemini, posts comment to PR.
5. **Track** — Usage counts checked against tier limits (Free/Pro).

---

## Project Structure

```
app/
├── (auth)/login/           Login page
├── api/auth/               better-auth handler
├── api/inngest/            Inngest serve endpoint
├── api/webhooks/github/    GitHub webhook receiver
├── dashboard/              Protected dashboard pages
│   ├── page.tsx            Stats, charts, contribution graph
│   ├── repository/         Browse & connect repos
│   ├── reviews/            Review history
│   ├── settings/           Profile & connected repos
│   └── subscriptions/      Plans & billing
├── layout.tsx              Root layout with providers
└── page.tsx                Auth gate entry point

components/
├── ui/                     shadcn/ui components
├── providers/              React Query, Theme providers
└── app-sidebar.tsx         Dashboard sidebar

inngest/
├── client.ts               Inngest config
└── functions/
    ├── index.ts             Repository indexing job
    └── review.ts            AI review generation job

lib/
├── auth.ts                 better-auth server config
├── auth-client.ts          better-auth browser client
├── db.ts                   Prisma client singleton
└── pinecone.ts             Pinecone client

module/
├── ai/                     Review engine & RAG
├── auth/                   Login UI & auth guards
├── dashboard/              Stats aggregation
├── github/                 Octokit operations
├── payment/                Subscription & billing
├── repository/             Repo connect/disconnect
├── review/                 Review history queries
└── settings/               Profile & repo management

prisma/
├── schema.prisma           Database schema
└── migrations/             Migration history
```

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Turbopack dev server |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
| `npx prisma generate` | Regenerate Prisma client |
| `npx prisma db push` | Push schema to DB |
| `npx prisma studio` | Open Prisma Studio |

---

## License

MIT
