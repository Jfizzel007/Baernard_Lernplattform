-- Multi-tenant + BYOK groundwork.
-- Adds email + encrypted API key columns to User. Does NOT touch existing
-- row data — the legacy "me" singleton is migrated by a separate one-shot
-- script in prisma/data-migrations/, run manually by the owner after deploy.

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "anthropicKey" TEXT,
ADD COLUMN     "anthropicKeyIv" TEXT,
ADD COLUMN     "email" TEXT,
ADD COLUMN     "keysUpdatedAt" TIMESTAMP(3),
ADD COLUMN     "openaiKey" TEXT,
ADD COLUMN     "openaiKeyIv" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
