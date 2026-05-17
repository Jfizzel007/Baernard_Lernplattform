import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { isCefrLevel } from "@/lib/cefr";
import { createNewCard, serializeCard } from "@/lib/srs/scheduler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CreateBody {
  word: string;
  translation: string;
  definition: string;
  exampleSentence: string;
  cefrLevel: string;
}

export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const url = new URL(req.url);
  const level = url.searchParams.get("level");
  const cards = await prisma.vocabCard.findMany({
    where: {
      userId: user.id,
      ...(level && isCefrLevel(level) ? { cefrLevel: level } : {}),
    },
    orderBy: { nextReviewAt: "asc" },
    take: 200,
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
  if (!body.word?.trim() || !body.translation?.trim()) {
    return Response.json({ error: "word and translation are required" }, { status: 400 });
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
