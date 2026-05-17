import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { getCuratedSet } from "@/lib/vocab-sets";
import { createNewCard, serializeCard } from "@/lib/srs/scheduler";
import { staggerDueDates, DAILY_NEW_CARD_LIMIT } from "@/lib/srs/dailyLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ImportBody {
  setId: string;
  /** User's daily-new-card preference; falls back to the server default. */
  dailyLimit?: number;
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  let body: ImportBody;
  try {
    body = (await req.json()) as ImportBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const set = getCuratedSet(body.setId);
  if (!set) {
    return Response.json({ error: "Unknown vocab set id" }, { status: 404 });
  }

  // Don't reset FSRS state on words the user already has.
  const existing = await prisma.vocabCard.findMany({
    where: {
      userId: user.id,
      word: { in: set.words.map((w) => w.word.toLowerCase()) },
    },
    select: { word: true },
  });
  const existingSet = new Set(existing.map((e) => e.word));

  const toCreate = set.words.filter((w) => !existingSet.has(w.word.toLowerCase()));
  const now = new Date();

  // Honor the user's daily new-card limit if provided; otherwise fall back
  // to the server default. Spread cards across days so they aren't all due
  // on the same day.
  const perDay =
    typeof body.dailyLimit === "number" && Number.isFinite(body.dailyLimit) && body.dailyLimit >= 1
      ? Math.min(200, Math.max(1, Math.round(body.dailyLimit)))
      : DAILY_NEW_CARD_LIMIT;
  const dueDates = staggerDueDates(toCreate.length, now, perDay);

  await prisma.$transaction(
    toCreate.map((w, i) => {
      const card = createNewCard(now);
      return prisma.vocabCard.create({
        data: {
          userId: user.id,
          word: w.word.toLowerCase(),
          translation: w.translation,
          definition: w.definition,
          exampleSentence: w.exampleSentence,
          cefrLevel: set.cefrLevel,
          fsrsState: serializeCard(card),
          // Stagger so today only DAILY_NEW_CARD_LIMIT become due.
          nextReviewAt: dueDates[i],
        },
      });
    })
  );

  return Response.json({
    added: toCreate.length,
    skipped: existingSet.size,
    total: set.words.length,
    dailyLimit: perDay,
  });
}
