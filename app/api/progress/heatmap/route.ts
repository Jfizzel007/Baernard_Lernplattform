import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Daily review counts for the last N days, in chronological order.
 * Used by the GitHub-style streak heatmap on the progress page.
 *
 * Only counts "real" reviews (wasShortcut = false). Shortcut clicks
 * are the "I already know this" path — they shouldn't paint the
 * heatmap green.
 *
 * Returns: { days: [{ date: "YYYY-MM-DD", count: number }, …] }
 *   - One entry per day even when count is 0, so the UI can render
 *     an empty square instead of skipping that date.
 */
export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return unauthorized();

  const url = new URL(req.url);
  const requestedDays = parseInt(url.searchParams.get("days") ?? "90", 10);
  const days = Math.max(7, Math.min(365, Number.isFinite(requestedDays) ? requestedDays : 90));

  const now = new Date();
  const startDate = new Date(now);
  startDate.setHours(0, 0, 0, 0);
  startDate.setDate(startDate.getDate() - (days - 1));

  // Pull only the columns we need; the date math is done in JS so we don't
  // rely on Postgres timezone settings being aligned with the user's locale.
  const logs = await prisma.reviewLog.findMany({
    where: {
      wasShortcut: false,
      reviewedAt: { gte: startDate },
      card: { userId: user.id },
    },
    select: { reviewedAt: true },
  });

  // Build a date-string keyed counter so we can fill 0-day slots later.
  const counts = new Map<string, number>();
  for (const log of logs) {
    const key = isoDay(log.reviewedAt);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const out: { date: string; count: number }[] = [];
  const cursor = new Date(startDate);
  for (let i = 0; i < days; i++) {
    const key = isoDay(cursor);
    out.push({ date: key, count: counts.get(key) ?? 0 });
    cursor.setDate(cursor.getDate() + 1);
  }

  return Response.json({ days: out });
}

function isoDay(d: Date): string {
  // YYYY-MM-DD in local time. Using toISOString() would shift hours and
  // misalign days across timezone boundaries; manual padding is simpler.
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
