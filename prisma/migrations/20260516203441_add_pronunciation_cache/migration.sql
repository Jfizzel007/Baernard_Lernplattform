-- CreateTable
CREATE TABLE "PronunciationCache" (
    "word" TEXT NOT NULL PRIMARY KEY,
    "ipa" TEXT,
    "audioUrl" TEXT,
    "lookedUpAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
