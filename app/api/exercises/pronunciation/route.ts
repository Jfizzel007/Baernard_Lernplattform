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
import {
  buildPronunciationGeneratorPrompt,
  type PronunciationContent,
  type PronunciationItem,
} from "@/lib/ai/prompts/pronunciationPrompt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CreateBody {
  level?: string;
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
  const level: CefrLevel = isCefrLevel(body.level)
    ? body.level
    : isCefrLevel(user.cefrLevel)
      ? user.cefrLevel
      : "A2";

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let content: PronunciationContent;
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_FAST_MODEL,
      max_tokens: 2048,
      messages: [
        { role: "user", content: buildPronunciationGeneratorPrompt({ level }) },
      ],
    });
    const text = messageText(result, "exercises/pronunciation");
    content = parseJson(text);
  } catch (err) {
    return apiError("exercises/pronunciation", err, "Generation failed", 502);
  }

  const exercise = await prisma.exercise.create({
    data: {
      userId: user.id,
      type: "pronunciation",
      cefrLevel: level,
      content: JSON.stringify(content),
    },
  });

  return Response.json({ exercise: { ...exercise, content } });
}

function parseJson(raw: string): PronunciationContent {
  const parsed = parseLooseJson<PronunciationContent>(raw);
  if (
    !parsed ||
    !Array.isArray(parsed.items) ||
    parsed.items.length === 0 ||
    // `text` is what the learner reads aloud and what the transcript is scored against.
    !parsed.items.every(
      (it: unknown) =>
        !!it &&
        typeof (it as PronunciationItem).text === "string" &&
        !!(it as PronunciationItem).text.trim()
    )
  ) {
    throw new Error("Pronunciation generator returned an unexpected shape");
  }
  return parsed;
}
