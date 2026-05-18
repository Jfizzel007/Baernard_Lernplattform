import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { isCefrLevel, type CefrLevel } from "@/lib/cefr";
import { getAnthropicClient, CLAUDE_FAST_MODEL } from "@/lib/ai/anthropic";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";
import { parseLooseJson } from "@/lib/ai/jsonParse";
import { buildVocabExtractionPrompt, type VocabExtraction } from "@/lib/ai/prompts/vocabExtractionPrompt";
import { createNewCard, serializeCard } from "@/lib/srs/scheduler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ExtractBody {
  word: string;
  contextSentence: string;
  level?: string;
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const limited = rateLimit(user.id);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);
  let body: ExtractBody;
  try {
    body = (await req.json()) as ExtractBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body.word?.trim() || !body.contextSentence?.trim()) {
    return Response.json(
      { error: "word and contextSentence are required" },
      { status: 400 }
    );
  }
  const level: CefrLevel =
    body.level && isCefrLevel(body.level)
      ? body.level
      : isCefrLevel(user.cefrLevel)
        ? user.cefrLevel
        : "B1";

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let extraction: VocabExtraction;
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_FAST_MODEL,
      max_tokens: 400,
      messages: [
        {
          role: "user",
          content: buildVocabExtractionPrompt({
            word: body.word,
            contextSentence: body.contextSentence,
            level,
          }),
        },
      ],
    });
    const text = result.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { text: string }).text)
      .join("");
    extraction = parseJson(text);
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Vocabulary extraction failed",
      },
      { status: 502 }
    );
  }

  const newCard = createNewCard();
  const card = await prisma.vocabCard.upsert({
    where: { userId_word: { userId: user.id, word: extraction.word.toLowerCase() } },
    update: {
      translation: extraction.translation,
      definition: extraction.definition,
      exampleSentence: extraction.exampleSentence,
      cefrLevel: level,
    },
    create: {
      userId: user.id,
      word: extraction.word.toLowerCase(),
      translation: extraction.translation,
      definition: extraction.definition,
      exampleSentence: extraction.exampleSentence,
      cefrLevel: level,
      fsrsState: serializeCard(newCard),
      nextReviewAt: newCard.due,
    },
  });

  return Response.json({ card });
}

function parseJson(raw: string): VocabExtraction {
  const parsed = parseLooseJson<VocabExtraction>(raw);
  if (
    typeof parsed.word !== "string" ||
    typeof parsed.translation !== "string" ||
    typeof parsed.definition !== "string" ||
    typeof parsed.exampleSentence !== "string"
  ) {
    throw new Error("Vocab extraction returned an unexpected shape");
  }
  return parsed as VocabExtraction;
}
