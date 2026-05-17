import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { staggerDueDates, DAILY_NEW_CARD_LIMIT } from "@/lib/srs/dailyLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
  });

  if (newCards.length === 0) {
    return Response.json({ updated: 0, dailyLimit: perDay });
  }

  const due = staggerDueDates(newCards.length, new Date(), perDay);

  await prisma.$transaction(
    newCards.map((c, i) =>
      prisma.vocabCard.update({
        where: { id: c.id },
        data: { nextReviewAt: due[i] },
      })
    )
  );

  return Response.json({
    updated: newCards.length,
    dailyLimit: perDay,
  });
}
