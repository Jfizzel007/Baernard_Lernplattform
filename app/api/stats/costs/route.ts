import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Per-1M-token prices in USD (public list prices as of 2026-10 for the
// default models in lib/ai/anthropic.ts: claude-opus-4-7 + claude-haiku-4-5).
// Update when the models or prices change.
const PRICES = {
  opusInput: 5,     // $/1M tokens
  opusOutput: 25,
  haikuInput: 1,
  haikuOutput: 5,
  whisperPerMinute: 0.006,
  ttsPer1M: 15,     // OpenAI tts-1
};

// Rough per-call token estimates (input + output) — these are honest guesses.
// Keep them conservative-ish so we under-promise.
const ESTIMATES = {
  chatTurnInputTokens: 1500,    // Opus — running history grows
  chatTurnOutputTokens: 220,
  vocabExtractInputTokens: 350, // Haiku
  vocabExtractOutputTokens: 200,
  clozeGenInputTokens: 600,     // Haiku
  clozeGenOutputTokens: 700,
  clozeGradeInputTokens: 800,
  clozeGradeOutputTokens: 600,
  listeningGenInputTokens: 500,
  listeningGenOutputTokens: 500,
  listeningGradeInputTokens: 700,
  listeningGradeOutputTokens: 400,
  pronunciationGenInputTokens: 400,
  pronunciationGenOutputTokens: 500,
  writingGenInputTokens: 400,
  writingGenOutputTokens: 400,
  writingGradeInputTokens: 1200, // Opus
  writingGradeOutputTokens: 1500,
  levelTestGenInputTokens: 1000,  // Opus
  levelTestGenOutputTokens: 2200,
  levelTestGradeInputTokens: 2200,
  levelTestGradeOutputTokens: 2000,
};

function priceFor(input: number, output: number, modelTier: "opus" | "haiku"): number {
  if (modelTier === "opus") {
    return (input / 1_000_000) * PRICES.opusInput + (output / 1_000_000) * PRICES.opusOutput;
  }
  return (input / 1_000_000) * PRICES.haikuInput + (output / 1_000_000) * PRICES.haikuOutput;
}

export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorized();

  const [userMessages, vocabCards, exercises, levelTestAttempts] = await Promise.all([
    prisma.message.count({
      where: { conversation: { userId: user.id }, role: "user" },
    }),
    prisma.vocabCard.count({ where: { userId: user.id } }),
    prisma.exercise.findMany({
      where: { userId: user.id },
      include: { _count: { select: { attempts: true } } },
    }),
    prisma.levelTestAttempt.count({
      where: { test: { userId: user.id } },
    }),
  ]);

  const counts = {
    clozeGen: exercises.filter((e) => e.type === "cloze").length,
    clozeGrade: exercises
      .filter((e) => e.type === "cloze")
      .reduce((s, e) => s + e._count.attempts, 0),
    listeningGen: exercises.filter((e) => e.type === "listening").length,
    listeningGrade: exercises
      .filter((e) => e.type === "listening")
      .reduce((s, e) => s + e._count.attempts, 0),
    pronunciationGen: exercises.filter((e) => e.type === "pronunciation").length,
    writingGen: exercises.filter((e) => e.type === "writing").length,
    writingGrade: exercises
      .filter((e) => e.type === "writing")
      .reduce((s, e) => s + e._count.attempts, 0),
    levelTestGen: 0, // we'd need to count LevelTest itself, but generation is 1:N with attempts.
    levelTestGrade: levelTestAttempts,
  };
  // We don't track LevelTest separately from attempts efficiently here; assume 1 generation per attempt as a worst-case approximation.
  counts.levelTestGen = levelTestAttempts;

  const breakdown = [
    {
      key: "chat",
      calls: userMessages,
      cost: userMessages * priceFor(ESTIMATES.chatTurnInputTokens, ESTIMATES.chatTurnOutputTokens, "opus"),
    },
    {
      key: "vocabExtract",
      calls: vocabCards, // every card had at least one extract OR import (import doesn't cost). Over-estimates a bit.
      cost: vocabCards * priceFor(ESTIMATES.vocabExtractInputTokens, ESTIMATES.vocabExtractOutputTokens, "haiku"),
    },
    {
      key: "clozeGen",
      calls: counts.clozeGen,
      cost: counts.clozeGen * priceFor(ESTIMATES.clozeGenInputTokens, ESTIMATES.clozeGenOutputTokens, "haiku"),
    },
    {
      key: "clozeGrade",
      calls: counts.clozeGrade,
      cost: counts.clozeGrade * priceFor(ESTIMATES.clozeGradeInputTokens, ESTIMATES.clozeGradeOutputTokens, "haiku"),
    },
    {
      key: "listeningGen",
      calls: counts.listeningGen,
      cost: counts.listeningGen * priceFor(ESTIMATES.listeningGenInputTokens, ESTIMATES.listeningGenOutputTokens, "haiku"),
    },
    {
      key: "listeningGrade",
      calls: counts.listeningGrade,
      cost: counts.listeningGrade * priceFor(ESTIMATES.listeningGradeInputTokens, ESTIMATES.listeningGradeOutputTokens, "haiku"),
    },
    {
      key: "pronunciationGen",
      calls: counts.pronunciationGen,
      cost: counts.pronunciationGen * priceFor(ESTIMATES.pronunciationGenInputTokens, ESTIMATES.pronunciationGenOutputTokens, "haiku"),
    },
    {
      key: "writingGen",
      calls: counts.writingGen,
      cost: counts.writingGen * priceFor(ESTIMATES.writingGenInputTokens, ESTIMATES.writingGenOutputTokens, "haiku"),
    },
    {
      key: "writingGrade",
      calls: counts.writingGrade,
      cost: counts.writingGrade * priceFor(ESTIMATES.writingGradeInputTokens, ESTIMATES.writingGradeOutputTokens, "opus"),
    },
    {
      key: "levelTestGen",
      calls: counts.levelTestGen,
      cost: counts.levelTestGen * priceFor(ESTIMATES.levelTestGenInputTokens, ESTIMATES.levelTestGenOutputTokens, "opus"),
    },
    {
      key: "levelTestGrade",
      calls: counts.levelTestGrade,
      cost: counts.levelTestGrade * priceFor(ESTIMATES.levelTestGradeInputTokens, ESTIMATES.levelTestGradeOutputTokens, "opus"),
    },
  ];

  const totalUsd = breakdown.reduce((s, b) => s + b.cost, 0);

  return Response.json(
    {
      totalUsd,
      breakdown,
      note: "Estimate based on call counts × typical token usage. Real billing in your Anthropic/OpenAI dashboard is the source of truth.",
    },
    { headers: { "cache-control": "private, max-age=300" } }
  );
}
