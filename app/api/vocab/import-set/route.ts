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

  // Build the full payload upfront, then bulk-insert in chunks. The old code
  // ran a single Prisma transaction with N nested .create() calls — fine for
  // the Cambridge YLE sets (~200 words) but the new B1 set has 3,410 words
  // and that hit the Vercel 60s function timeout, returning a truncated
  // response that broke the client JSON parse.
  // createMany is a single INSERT with multiple VALUES under the hood, so
  // 3,410 rows complete in well under a second.
  const rows = toCreate.map((w, i) => {
    const card = createNewCard(now);
    return {
      userId: user.id,
      word: w.word.toLowerCase(),
      translation: w.translation,
      definition: w.definition,
      exampleSentence: w.exampleSentence,
      cefrLevel: set.cefrLevel,
      fsrsState: serializeCard(card),
      nextReviewAt: dueDates[i],
    };
  });

  // Chunk to stay under Postgres' 65,535 bound parameters per query. Each
  // row binds ~8 parameters; 500 rows × 8 = 4,000 params with comfortable
  // headroom for future schema additions.
  const CHUNK = 500;
  for (let i = 0; i < rows.length; i += CHUNK) {
    await prisma.vocabCard.createMany({
      data: rows.slice(i, i + CHUNK),
    });
  }

  return Response.json({
    added: toCreate.length,
    skipped: existingSet.size,
    total: set.words.length,
    dailyLimit: perDay,
  });
}
