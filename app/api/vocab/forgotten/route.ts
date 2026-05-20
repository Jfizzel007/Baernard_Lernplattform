import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Top-N "forgotten" words — cards the user keeps getting wrong.
 *
 * Score = (again-count + 0.5·hard-count) ÷ total-reviews, weighted by total
 * reviews so a card flubbed once doesn't beat one flubbed eight times.
 * Shortcut reviews (wasShortcut=true) are excluded — those are "kenne ich
 * schon" clicks, not actual recall attempts.
 */
export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return unauthorized();

  const url = new URL(req.url);
  const limit = Math.max(
    1,
    Math.min(100, parseInt(url.searchParams.get("limit") ?? "20", 10) || 20)
  );

  // Pull all real reviews for this user's cards. Cheaper than a SQL GROUP BY
  // through Prisma because we want to compute a weighted score per card,
  // not a flat count.
  const logs = await prisma.reviewLog.findMany({
    where: {
      wasShortcut: false,
      card: { userId: user.id },
    },
    select: {
      cardId: true,
      rating: true,
    },
  });

  // Aggregate per card.
  const stats = new Map<string, { again: number; hard: number; good: number; easy: number; total: number }>();
  for (const log of logs) {
    let s = stats.get(log.cardId);
    if (!s) {
      s = { again: 0, hard: 0, good: 0, easy: 0, total: 0 };
      stats.set(log.cardId, s);
    }
    s.total++;
    if (log.rating === 1) s.again++;
    else if (log.rating === 2) s.hard++;
    else if (log.rating === 3) s.good++;
    else if (log.rating === 4) s.easy++;
  }

  // Score & rank. We require at least 2 reviews to be eligible — one flub
  // out of one review isn't enough signal.
  const scored = [...stats.entries()]
    .filter(([, s]) => s.total >= 2)
    .map(([cardId, s]) => ({
      cardId,
      againCount: s.again,
      hardCount: s.hard,
      totalReviews: s.total,
      // Weighted error rate, with a small +log(total) bonus so cards reviewed
      // many times outweigh nearly-untested ones at the same error rate.
      score: (s.again + 0.5 * s.hard) / s.total + Math.log(s.total) * 0.05,
    }))
    .filter((x) => x.againCount + x.hardCount > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  if (scored.length === 0) {
    return Response.json({ cards: [] });
  }

  // Hydrate with card content.
  const cards = await prisma.vocabCard.findMany({
    where: {
      id: { in: scored.map((s) => s.cardId) },
      userId: user.id,
    },
    select: {
      id: true,
      word: true,
      translation: true,
      definition: true,
      exampleSentence: true,
      cefrLevel: true,
    },
  });
  const byId = new Map(cards.map((c) => [c.id, c]));

  // Preserve the sort order from the scored list.
  const out = scored
    .map((s) => {
      const c = byId.get(s.cardId);
      if (!c) return null;
      return {
        ...c,
        againCount: s.againCount,
        hardCount: s.hardCount,
        totalReviews: s.totalReviews,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return Response.json({ cards: out });
}
