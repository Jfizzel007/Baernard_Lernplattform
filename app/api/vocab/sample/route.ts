import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Returns a single "sample" card to feature on the home page:
 * - prefers a card that is due NOW
 * - falls back to the next-due card
 * - returns null if the user has no cards
 */
export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorized();
  const now = new Date();

  // First try: any due card.
  const due = await prisma.vocabCard.findFirst({
    where: { userId: user.id, nextReviewAt: { lte: now } },
    orderBy: { nextReviewAt: "asc" },
  });
  let card = due;
  if (!card) {
    card = await prisma.vocabCard.findFirst({
      where: { userId: user.id },
      orderBy: { nextReviewAt: "asc" },
    });
  }
  if (!card) {
    return Response.json(
      { card: null },
      { headers: { "cache-control": "no-store" } }
    );
  }

  return Response.json(
    {
      card: {
        id: card.id,
        word: card.word,
        translation: card.translation,
        definition: card.definition,
        exampleSentence: card.exampleSentence,
        cefrLevel: card.cefrLevel,
        nextReviewAt: card.nextReviewAt.toISOString(),
        isDue: card.nextReviewAt.getTime() <= now.getTime(),
      },
    },
    { headers: { "cache-control": "no-store" } }
  );
}
