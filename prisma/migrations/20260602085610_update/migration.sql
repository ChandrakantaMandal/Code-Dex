/*
  Warnings:

  - You are about to drop the column `subscriptionStarus` on the `user` table. All the data in the column will be lost.
  - You are about to drop the column `repositotyCount` on the `user_usage` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[polarCustomerId]` on the table `user` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[polarSubscriptionId]` on the table `user` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "user" DROP COLUMN "subscriptionStarus",
ADD COLUMN     "polarCustomerId" TEXT,
ADD COLUMN     "polarSubscriptionId" TEXT,
ADD COLUMN     "subscriptionStatus" TEXT;

-- AlterTable
ALTER TABLE "user_usage" DROP COLUMN "repositotyCount",
ADD COLUMN     "repositoryCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "reviewCounts" JSONB NOT NULL DEFAULT '{}';

-- CreateIndex
CREATE UNIQUE INDEX "user_polarCustomerId_key" ON "user"("polarCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "user_polarSubscriptionId_key" ON "user"("polarSubscriptionId");
