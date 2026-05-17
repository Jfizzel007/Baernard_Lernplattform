import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import {
  deserializeCard,
  scheduleNext,
  serializeCard,
  type SrsRating,
} from "@/lib/srs/scheduler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, ctx: RouteContext) {
  const { id } = await ctx.params;
  const user = await requireUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => ({}))) as {
    rating?: number;
    shortcut?: boolean;
  };
  const rating = body.rating;
  const shortcut = body.shortcut === true;
  if (rating !== 1 && rating !== 2 && rating !== 3 && rating !== 4) {
    return Response.json(
      { error: "rating must be 1, 2, 3 or 4" },
      { status: 400 }
    );
  }

  const card = await prisma.vocabCard.findFirst({
    where: { id, userId: user.id },
  });
  if (!card) {
    return Response.json({ error: "Card not found" }, { status: 404 });
  }

  const state = deserializeCard(card.fsrsState);
  const result = scheduleNext(state, rating as SrsRating);

  const [updated] = await prisma.$transaction([
    prisma.vocabCard.update({
      where: { id: card.id },
      data: {
        fsrsState: serializeCard(result.card),
        nextReviewAt: result.nextReviewAt,
      },
    }),
    prisma.reviewLog.create({
      data: { cardId: card.id, rating, wasShortcut: shortcut },
    }),
  ]);

  return Response.json({
    card: updated,
    nextReviewAt: result.nextReviewAt.toISOString(),
  });
}
