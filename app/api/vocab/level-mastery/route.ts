import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { isCefrLevel } from "@/lib/cefr";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Computes "level mastery" for a CEFR level the user is studying.
 *
 * Returns:
 *   - cards / known: how many of this level's cards the user has marked Easy or Shortcut
 *   - clozePassed: has at least one cloze attempt at this level scored >= 0.8?
 *   - recommendation: what to do next (do cloze, do level test, or nothing)
 *
 * The done-screen of the review session uses this to nudge the user forward
 * once they've effectively mastered the curated vocab for their level.
 */

const KNOWN_THRESHOLD = 0.9; // 90% of cards considered known
const CLOZE_PASS_SCORE = 0.8;

export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const url = new URL(req.url);
  const levelParam = url.searchParams.get("level");
  const level = levelParam && isCefrLevel(levelParam) ? levelParam : user.cefrLevel;
  if (!isCefrLevel(level)) {
    return Response.json({ error: "Invalid level" }, { status: 400 });
  }

  // 1) Vocab card IDs on this level — count + ids only, no review payload.
  const levelCards = await prisma.vocabCard.findMany({
    where: { userId: user.id, cefrLevel: level },
    select: { id: true },
  });
  const totalCards = levelCards.length;

  // 2) Which of those cards have at least one "known" review? Use groupBy so
  // we never load review-log payloads — Postgres just counts on its side.
  // A card counts as "known" when rating >= 3 (Good/Easy) OR wasShortcut.
  const knownCards = totalCards
    ? (
        await prisma.reviewLog.groupBy({
          by: ["cardId"],
          where: {
            cardId: { in: levelCards.map((c) => c.id) },
            OR: [{ rating: { gte: 3 } }, { wasShortcut: true }],
          },
        })
      ).length
    : 0;
  const knownRatio = totalCards > 0 ? knownCards / totalCards : 0;

  // 3) Has the user passed at least one cloze attempt on this level with >= 80%?
  //    Hit ExerciseAttempt directly; skipping the parent Exercise wrapper avoids
  //    pulling Exercise rows we don't need.
  const attempts = await prisma.exerciseAttempt.findMany({
    where: {
      exercise: { userId: user.id, type: "cloze", cefrLevel: level },
    },
    select: { result: true },
  });

  let clozeBestScore = 0;
  for (const a of attempts) {
    try {
      const parsed = JSON.parse(a.result) as { score?: number };
      if (typeof parsed.score === "number") {
        clozeBestScore = Math.max(clozeBestScore, parsed.score);
      }
    } catch {
      /* ignore — malformed result, doesn't count */
    }
  }
  const clozeAttempts = attempts.length;
  const clozePassed = clozeBestScore >= CLOZE_PASS_SCORE;

  // 3) Has the user already passed the level test for this level?
  const achievement = await prisma.levelAchievement.findUnique({
    where: { userId_cefrLevel: { userId: user.id, cefrLevel: level } },
  });
  const levelTestPassed = !!achievement;

  // 4) Decide on a recommendation.
  // We only nudge if the user has actually built up a non-trivial vocabulary
  // and largely mastered it.
  let recommendation: "doCloze" | "doTest" | "alreadyPassed" | null = null;
  if (totalCards >= 5 && knownRatio >= KNOWN_THRESHOLD) {
    if (levelTestPassed) recommendation = "alreadyPassed";
    else if (clozePassed) recommendation = "doTest";
    else recommendation = "doCloze";
  }

  return Response.json(
    {
      level,
      totalCards,
      knownCards,
      knownRatio,
      clozeAttempts,
      clozeBestScore,
      clozePassed,
      levelTestPassed,
      recommendation,
    },
    { headers: { "cache-control": "no-store" } }
  );
}
