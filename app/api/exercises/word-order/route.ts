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
import { toWordOrderItems } from "@/lib/wordOrder";
import {
  buildWordOrderGenerator,
  type WordOrderContent,
} from "@/lib/ai/prompts/wordOrderPrompt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CreateBody {
  level?: unknown;
  topic?: unknown;
  count?: unknown;
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const limited = rateLimit(user.id);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);
  let body: CreateBody = {};
  try {
    const raw: unknown = await req.json();
    if (raw && typeof raw === "object") body = raw as CreateBody;
  } catch {
    /* empty body is fine */
  }
  if (exceeds(body.topic, LIMITS.promptField)) {
    return tooLong("topic", LIMITS.promptField);
  }
  const topic =
    typeof body.topic === "string" && body.topic.trim() ? body.topic.trim() : undefined;
  const count =
    typeof body.count === "number" && Number.isFinite(body.count) ? body.count : undefined;
  const level: CefrLevel = isCefrLevel(body.level)
    ? body.level
    : isCefrLevel(user.cefrLevel)
      ? user.cefrLevel
      : "A2";

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let content: WordOrderContent;
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_FAST_MODEL,
      // Up to 8 items, each with german + rule + every acceptable ordering:
      // ~1,500 tokens used to cut the JSON off mid-item. Unused room is free.
      max_tokens: 4000,
      messages: [
        {
          role: "user",
          content: buildWordOrderGenerator({ level, topic, count }),
        },
      ],
    });
    content = parseContent(messageText(result, "exercises/word-order"), level, topic);
  } catch (err) {
    return apiError("exercises/word-order", err, "Generation failed", 502);
  }

  const exercise = await prisma.exercise.create({
    data: {
      userId: user.id,
      type: "word-order",
      cefrLevel: level,
      topic: topic ?? null,
      content: JSON.stringify(content),
    },
  });

  return Response.json({ exercise: { ...exercise, content } });
}

/**
 * Validates the model output. Every stored item gets an `acceptable` list
 * built only from the reference's own words, falling back to [correct].
 */
function parseContent(
  raw: string,
  level: CefrLevel,
  topic: string | undefined
): WordOrderContent {
  const parsed: unknown = parseLooseJson(raw);
  const obj =
    parsed && typeof parsed === "object" ? (parsed as { topic?: unknown; items?: unknown }) : {};
  const items = toWordOrderItems(obj.items);
  if (items.length === 0) {
    throw new Error("Word-order generator returned an unexpected shape");
  }
  return {
    cefrLevel: level,
    topic:
      typeof obj.topic === "string" && obj.topic.trim()
        ? obj.topic.trim()
        : (topic ?? "everyday life"),
    items,
  };
}
