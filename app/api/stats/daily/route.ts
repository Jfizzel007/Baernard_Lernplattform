import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { dayKey, shiftDayKey, startOfDayKey } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface DailyPoint {
  date: string;     // YYYY-MM-DD
  reviews: number;  // total reviews on that day
  newCards: number; // cards created on that day
}

/**
 * Returns per-day aggregates over the last `days` days (default 30), oldest
 * first, bucketed by German calendar day. Used by the progress charts and
 * (with days=1) by the daily-goal sidebar.
 */
export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const url = new URL(req.url);
  const requested = parseInt(url.searchParams.get("days") ?? "30", 10);
  const days = Math.max(1, Math.min(180, Number.isFinite(requested) ? requested : 30));

  const firstKey = shiftDayKey(dayKey(new Date()), -(days - 1));
  const since = startOfDayKey(firstKey);

  const [reviews, cards] = await Promise.all([
    prisma.reviewLog.findMany({
      where: {
        card: { userId: user.id },
        reviewedAt: { gte: since },
        wasShortcut: false,
      },
      select: { reviewedAt: true },
    }),
    prisma.vocabCard.findMany({
      where: { userId: user.id, createdAt: { gte: since } },
      select: { createdAt: true },
    }),
  ]);

  const buckets = new Map<string, DailyPoint>();
  for (let i = 0; i < days; i++) {
    const key = shiftDayKey(firstKey, i);
    buckets.set(key, { date: key, reviews: 0, newCards: 0 });
  }

  for (const r of reviews) {
    const key = dayKey(r.reviewedAt);
    const b = buckets.get(key);
    if (b) b.reviews++;
  }
  for (const c of cards) {
    const key = dayKey(c.createdAt);
    const b = buckets.get(key);
    if (b) b.newCards++;
  }

  return Response.json(
    { days: Array.from(buckets.values()) },
    { headers: { "cache-control": "no-store" } }
  );
}

