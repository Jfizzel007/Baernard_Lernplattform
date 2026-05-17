import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { computeStreak } from "@/lib/streak";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorized();
  // Shortcuts ("I already know it") don't count toward the streak —
  // the user didn't actually have to learn anything.
  const logs = await prisma.reviewLog.findMany({
    where: { card: { userId: user.id }, wasShortcut: false },
    orderBy: { reviewedAt: "asc" },
    select: { reviewedAt: true },
  });
  const snapshot = computeStreak(logs.map((l) => l.reviewedAt));
  return Response.json(snapshot, {
    // Force-dynamic above: must not cache, otherwise the streak chip
    // doesn't update right after the user finishes a review.
    headers: { "cache-control": "no-store" },
  });
}
