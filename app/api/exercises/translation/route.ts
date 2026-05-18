import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { isCefrLevel, type CefrLevel } from "@/lib/cefr";
import { getAnthropicClient, CLAUDE_FAST_MODEL } from "@/lib/ai/anthropic";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";
import { parseLooseJson } from "@/lib/ai/jsonParse";
import {
  buildTranslationGenerator,
  TRANSLATION_DEFAULT_COUNT,
  type TranslationContent,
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
      max_tokens: 1500,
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
    const text = result.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { text: string }).text)
      .join("");
    content = parseJson(text);
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Generation failed" },
      { status: 502 }
    );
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
  if (!parsed || !Array.isArray(parsed.items) || parsed.items.length === 0) {
    throw new Error("Translation generator returned an unexpected shape");
  }
  return parsed as TranslationContent;
}
