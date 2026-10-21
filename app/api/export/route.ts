import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Returns a single JSON download with everything the user has built up:
 * - vocab cards + FSRS state
 * - review logs
 * - conversations + messages
 * - exercises + attempts (cloze, listening, pronunciation, writing)
 * - level achievements
 *
 * Sized for a personal app — fine to load into memory.
 */
export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorized();

  const [vocabCards, reviewLogs, conversations, exercises, achievements] = await Promise.all([
    prisma.vocabCard.findMany({ where: { userId: user.id } }),
    prisma.reviewLog.findMany({ where: { card: { userId: user.id } } }),
    prisma.conversation.findMany({
      where: { userId: user.id },
      include: { messages: { orderBy: [{ createdAt: "asc" }, { role: "desc" }] } },
    }),
    prisma.exercise.findMany({
      where: { userId: user.id },
      include: { attempts: { orderBy: { attemptedAt: "asc" } } },
    }),
    prisma.levelAchievement.findMany({ where: { userId: user.id } }),
  ]);

  const payload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    user: { id: user.id, name: user.name, cefrLevel: user.cefrLevel },
    vocabCards,
    reviewLogs,
    conversations,
    exercises,
    achievements,
    counts: {
      vocabCards: vocabCards.length,
      reviewLogs: reviewLogs.length,
      conversations: conversations.length,
      exercises: exercises.length,
      achievements: achievements.length,
    },
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="baernard-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
