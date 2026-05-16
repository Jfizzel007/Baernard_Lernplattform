-- CreateTable
CREATE TABLE "LevelTest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "cefrLevel" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "LevelTestAttempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "testId" TEXT NOT NULL,
    "result" TEXT NOT NULL,
    "score" REAL NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "attemptedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LevelTestAttempt_testId_fkey" FOREIGN KEY ("testId") REFERENCES "LevelTest" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LevelAchievement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "cefrLevel" TEXT NOT NULL,
    "score" REAL NOT NULL,
    "passedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LevelAchievement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "LevelTest_userId_createdAt_idx" ON "LevelTest"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "LevelTestAttempt_testId_attemptedAt_idx" ON "LevelTestAttempt"("testId", "attemptedAt");

-- CreateIndex
CREATE UNIQUE INDEX "LevelAchievement_userId_cefrLevel_key" ON "LevelAchievement"("userId", "cefrLevel");
