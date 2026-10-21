import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { staggerDueDates, DAILY_NEW_CARD_LIMIT } from "@/lib/srs/dailyLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// A full B1 set is ~3,400 new cards; give the batched update headroom on a
// cold start (Vercel's default is 10s).
export const maxDuration = 60;

interface RestaggerBody {
  dailyLimit?: number;
}

/**
 * Re-distribute new cards (no review history) across days,
 * honoring the user's daily-limit preference (or the server default).
 */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  let body: RestaggerBody = {};
  try {
    body = (await req.json()) as RestaggerBody;
  } catch {
    /* empty body is fine */
  }
  const perDay =
    typeof body.dailyLimit === "number" && Number.isFinite(body.dailyLimit) && body.dailyLimit >= 1
      ? Math.min(200, Math.max(1, Math.round(body.dailyLimit)))
      : DAILY_NEW_CARD_LIMIT;

  const newCards = await prisma.vocabCard.findMany({
    where: {
      userId: user.id,
      reviewLogs: { none: {} },
    },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });

  if (newCards.length === 0) {
    return Response.json({ updated: 0, dailyLimit: perDay });
  }

  const due = staggerDueDates(newCards.length, new Date(), perDay);

  // One updateMany per day (≤ perDay cards each) instead of one UPDATE per
  // card — thousands of single-row round trips blew the function timeout.
  // Cards of the same day share that day's first due timestamp.
  const updates = [];
  for (let i = 0; i < newCards.length; i += perDay) {
    updates.push(
      prisma.vocabCard.updateMany({
        where: {
          userId: user.id,
          id: { in: newCards.slice(i, i + perDay).map((c) => c.id) },
        },
        data: { nextReviewAt: due[i] },
      })
    );
  }
  await prisma.$transaction(updates);

  return Response.json({
    updated: newCards.length,
    dailyLimit: perDay,
  });
}
