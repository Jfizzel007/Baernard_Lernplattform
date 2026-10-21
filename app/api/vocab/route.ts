import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { isCefrLevel } from "@/lib/cefr";
import { createNewCard, serializeCard } from "@/lib/srs/scheduler";
import { LIMITS, exceeds, tooLong } from "@/lib/api/limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CreateBody {
  word: string;
  translation: string;
  definition: string;
  exampleSentence: string;
  cefrLevel: string;
}

const DEFAULT_LIST_LIMIT = 200;
const MAX_LIST_LIMIT = 1000;

export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const url = new URL(req.url);
  const level = url.searchParams.get("level");
  // The audio-only player asks for more than the default page (limit=500).
  const limitParam = parseInt(url.searchParams.get("limit") ?? "", 10);
  const take = Number.isFinite(limitParam)
    ? Math.min(MAX_LIST_LIMIT, Math.max(1, limitParam))
    : DEFAULT_LIST_LIMIT;
  const cards = await prisma.vocabCard.findMany({
    where: {
      userId: user.id,
      ...(level && isCefrLevel(level) ? { cefrLevel: level } : {}),
    },
    orderBy: { nextReviewAt: "asc" },
    take,
  });
  return Response.json({ cards });
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  let body: CreateBody;
  try {
    body = (await req.json()) as CreateBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (
    typeof body.word !== "string" ||
    typeof body.translation !== "string" ||
    !body.word.trim() ||
    !body.translation.trim()
  ) {
    return Response.json({ error: "word and translation are required" }, { status: 400 });
  }
  if (exceeds(body.word, LIMITS.vocabWord)) return tooLong("word", LIMITS.vocabWord);
  for (const field of ["translation", "definition", "exampleSentence"] as const) {
    if (exceeds(body[field], LIMITS.vocabField)) return tooLong(field, LIMITS.vocabField);
  }
  const level = isCefrLevel(body.cefrLevel) ? body.cefrLevel : user.cefrLevel;
  const newCard = createNewCard();
  const card = await prisma.vocabCard.upsert({
    where: { userId_word: { userId: user.id, word: body.word.trim().toLowerCase() } },
    update: {
      translation: body.translation,
      definition: body.definition,
      exampleSentence: body.exampleSentence,
      cefrLevel: level,
    },
    create: {
      userId: user.id,
      word: body.word.trim().toLowerCase(),
      translation: body.translation,
      definition: body.definition,
      exampleSentence: body.exampleSentence,
      cefrLevel: level,
      fsrsState: serializeCard(newCard),
      nextReviewAt: newCard.due,
    },
  });
  return Response.json({ card });
}
