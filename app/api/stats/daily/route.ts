import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface DailyPoint {
  date: string;     // YYYY-MM-DD
  reviews: number;  // total reviews on that day
  newCards: number; // cards created on that day
}

/**
 * Returns per-day aggregates over the last `days` days (default 30).
 * Used by the progress charts.
 */
export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const url = new URL(req.url);
  const days = Math.max(7, Math.min(180, parseInt(url.searchParams.get("days") ?? "30", 10)));

  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (days - 1));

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
    const d = new Date(since);
    d.setDate(d.getDate() + i);
    const key = toDayKey(d);
    buckets.set(key, { date: key, reviews: 0, newCards: 0 });
  }

  for (const r of reviews) {
    const key = toDayKey(r.reviewedAt);
    const b = buckets.get(key);
    if (b) b.reviews++;
  }
  for (const c of cards) {
    const key = toDayKey(c.createdAt);
    const b = buckets.get(key);
    if (b) b.newCards++;
  }

  return Response.json(
    { days: Array.from(buckets.values()) },
    { headers: { "cache-control": "no-store" } }
  );
}

function toDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
