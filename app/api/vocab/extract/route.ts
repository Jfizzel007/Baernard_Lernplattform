import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { isCefrLevel, type CefrLevel } from "@/lib/cefr";
import { getAnthropicClient, CLAUDE_FAST_MODEL } from "@/lib/ai/anthropic";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";
import { parseLooseJson } from "@/lib/ai/jsonParse";
import { messageText } from "@/lib/ai/messageText";
import { apiError } from "@/lib/api/errors";
import { LIMITS, exceeds, tooLong } from "@/lib/api/limits";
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
  if (
    typeof body.word !== "string" ||
    typeof body.contextSentence !== "string" ||
    !body.word.trim() ||
    !body.contextSentence.trim()
  ) {
    return Response.json(
      { error: "word and contextSentence are required" },
      { status: 400 }
    );
  }
  // Not LIMITS.vocabWord: the chat's "save correction" button sends the whole
  // corrected phrase as `word`, which can run past 100 characters.
  if (exceeds(body.word, LIMITS.promptField)) return tooLong("word", LIMITS.promptField);
  const contextSentence = clipContext(body.contextSentence, body.word);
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
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: buildVocabExtractionPrompt({
            word: body.word,
            contextSentence,
            level,
          }),
        },
      ],
    });
    const text = messageText(result, "vocab/extract");
    extraction = parseJson(text);
  } catch (err) {
    return apiError("vocab/extract", err, "Vocabulary extraction failed", 502);
  }

  // A card for this lemma may already exist — hand-curated (e.g. the
  // false-friend note "(NICHT aktuell!)" on "actually") or weeks into its
  // review schedule. Saving the word again from chat, reader or cloze must not
  // overwrite it or reset its level: the empty update makes this create-only
  // and returns the existing card untouched.
  const word = extraction.word.trim().toLowerCase();
  const newCard = createNewCard();
  const card = await prisma.vocabCard.upsert({
    where: { userId_word: { userId: user.id, word } },
    update: {},
    create: {
      userId: user.id,
      word,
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

/**
 * The context only disambiguates the word, and callers can send far more than
 * a sentence: the chat's save-word popover passes the whole assistant reply,
 * and the reader's findSentence() returns an entire text that has no sentence
 * punctuation. Rather than reject those saves, keep a LIMITS.vocabField-sized
 * window around the word (or the start, if the word isn't found verbatim).
 */
function clipContext(context: string, word: string): string {
  const max = LIMITS.vocabField;
  if (context.length <= max) return context;
  const at = context.toLowerCase().indexOf(word.trim().toLowerCase());
  const start = Math.min(Math.max(0, at - max / 2), context.length - max);
  return context.slice(start, start + max);
}

function parseJson(raw: string): VocabExtraction {
  const parsed = parseLooseJson<VocabExtraction>(raw);
  if (
    !parsed ||
    typeof parsed.word !== "string" ||
    typeof parsed.translation !== "string" ||
    typeof parsed.definition !== "string" ||
    typeof parsed.exampleSentence !== "string" ||
    // The lemma becomes the card's unique key, the translation its back side.
    !parsed.word.trim() ||
    !parsed.translation.trim()
  ) {
    throw new Error("Vocab extraction returned an unexpected shape");
  }
  return parsed as VocabExtraction;
}
