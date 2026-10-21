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
import {
  buildTranslationGenerator,
  TRANSLATION_DEFAULT_COUNT,
  type TranslationContent,
  type TranslationItem,
} from "@/lib/ai/prompts/translationPrompts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CreateBody {
  level?: string;
  topic?: string;
  count?: number;
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const limited = rateLimit(user.id);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);
  let body: CreateBody = {};
  try {
    body = (await req.json()) as CreateBody;
  } catch {
    /* ignore */
  }
  // The topic goes into the prompt and is stored with the exercise.
  if (body.topic != null && typeof body.topic !== "string") {
    return Response.json({ error: "topic must be a string" }, { status: 400 });
  }
  if (exceeds(body.topic, LIMITS.promptField)) return tooLong("topic", LIMITS.promptField);
  const level: CefrLevel = isCefrLevel(body.level)
    ? body.level
    : isCefrLevel(user.cefrLevel)
      ? user.cefrLevel
      : "A2";

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let content: TranslationContent;
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_FAST_MODEL,
      // Up to 8 items, each a German sentence + reference + German note.
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: buildTranslationGenerator({
            level,
            topic: body.topic,
            count: body.count ?? TRANSLATION_DEFAULT_COUNT,
          }),
        },
      ],
    });
    const text = messageText(result, "exercises/translation");
    content = parseJson(text);
  } catch (err) {
    return apiError("exercises/translation", err, "Generation failed", 502);
  }

  const exercise = await prisma.exercise.create({
    data: {
      userId: user.id,
      type: "translation",
      cefrLevel: level,
      topic: body.topic ?? null,
      content: JSON.stringify(content),
    },
  });

  return Response.json({ exercise: { ...exercise, content } });
}

function parseJson(raw: string): TranslationContent {
  const parsed = parseLooseJson<TranslationContent>(raw);
  if (
    !parsed ||
    !Array.isArray(parsed.items) ||
    parsed.items.length === 0 ||
    !parsed.items.every(isItem)
  ) {
    throw new Error("Translation generator returned an unexpected shape");
  }
  return parsed as TranslationContent;
}

/** Each item needs the German source to show and the reference the grader compares to. */
function isItem(it: unknown): boolean {
  return (
    !!it &&
    typeof (it as TranslationItem).german === "string" &&
    !!(it as TranslationItem).german.trim() &&
    typeof (it as TranslationItem).reference === "string"
  );
}
