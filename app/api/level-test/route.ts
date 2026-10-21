import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { isCefrLevel, type CefrLevel } from "@/lib/cefr";
import { getAnthropicClient, CLAUDE_MODEL } from "@/lib/ai/anthropic";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";
import { parseLooseJson } from "@/lib/ai/jsonParse";
import { messageText } from "@/lib/ai/messageText";
import { apiError } from "@/lib/api/errors";
import {
  buildLevelTestGeneratorPrompt,
  LEVEL_TEST_ITEM_COUNT,
  LEVEL_TEST_PASS_THRESHOLD,
  type LevelTestContent,
  type LevelTestItem,
} from "@/lib/ai/prompts/levelTestPrompts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CreateBody {
  level: string;
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const limited = rateLimit(user.id);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);
  let body: CreateBody;
  try {
    body = (await req.json()) as CreateBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!isCefrLevel(body.level)) {
    return Response.json({ error: "Invalid CEFR level" }, { status: 400 });
  }
  const level = body.level;

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let content: LevelTestContent;
  try {
    // Use the strong model for test generation — quality matters here.
    // 16 items of JSON run ~1.5–2.5k tokens (more at C1/C2); the cap leaves
    // ample headroom so a test is never cut off mid-JSON.
    const result = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: buildLevelTestGeneratorPrompt({ level }),
        },
      ],
    });
    content = parseContent(messageText(result, "level-test"), level);
  } catch (err) {
    return apiError("level-test", err, "Generation failed", 502);
  }

  const test = await prisma.levelTest.create({
    data: {
      userId: user.id,
      cefrLevel: level,
      content: JSON.stringify(content),
    },
  });

  return Response.json({ test: { ...test, content } });
}

/**
 * Validates the generator output before it is saved and rebuilds each item
 * from its known fields only. A test with the wrong item count, an unusable
 * answer key or an empty prompt fails here (→ 502) instead of breaking — or
 * being graded wrongly — later.
 */
function parseContent(raw: string, level: CefrLevel): LevelTestContent {
  const parsed = parseLooseJson<unknown>(raw);
  const items: unknown = isRecord(parsed) ? parsed.items : undefined;
  if (!Array.isArray(items) || items.length !== LEVEL_TEST_ITEM_COUNT) {
    throw new Error(
      `Level-test generator returned ${Array.isArray(items) ? items.length : "no"} items, expected ${LEVEL_TEST_ITEM_COUNT}`
    );
  }
  const list: unknown[] = items;
  return {
    // Level and pass threshold are the server's, whatever the model wrote.
    cefrLevel: level,
    passThreshold: LEVEL_TEST_PASS_THRESHOLD,
    items: list.map(parseItem),
  };
}

function parseItem(raw: unknown, i: number): LevelTestItem {
  if (!isRecord(raw)) return malformed(i, "not an object");
  const prompt = text(raw.prompt);
  if (!prompt) return malformed(i, "empty prompt");
  switch (raw.kind) {
    case "vocab_translate": {
      const expected = text(raw.expected);
      const { direction } = raw;
      if (!expected) return malformed(i, "no expected answer");
      if (direction !== "en_to_native" && direction !== "native_to_en") {
        return malformed(i, "unknown direction");
      }
      return {
        kind: "vocab_translate",
        prompt,
        source: text(raw.source) ?? "",
        expected,
        ...acceptable(raw.acceptable),
        direction,
      };
    }
    case "cloze": {
      const expected = text(raw.expected);
      if (!expected) return malformed(i, "no expected answer");
      return {
        kind: "cloze",
        prompt,
        expected,
        ...acceptable(raw.acceptable),
        translation: text(raw.translation) ?? "",
      };
    }
    case "multiple_choice": {
      const options = texts(raw.options);
      const { expectedIndex } = raw;
      if (!options || options.length < 2) return malformed(i, "needs 2+ options");
      // Duplicates would make index-based grading reject a "right" answer.
      if (new Set(options.map((o) => o.toLowerCase())).size < options.length) {
        return malformed(i, "duplicate options");
      }
      if (
        typeof expectedIndex !== "number" ||
        !Number.isInteger(expectedIndex) ||
        expectedIndex < 0 ||
        expectedIndex >= options.length
      ) {
        return malformed(i, "expectedIndex out of range");
      }
      return {
        kind: "multiple_choice",
        prompt,
        options,
        expectedIndex,
        explanation: text(raw.explanation) ?? "",
      };
    }
    case "sentence_order": {
      const shuffled = texts(raw.shuffled);
      const expected = text(raw.expected);
      if (!shuffled || shuffled.length < 2) return malformed(i, "needs 2+ words");
      if (!expected) return malformed(i, "no expected sentence");
      return { kind: "sentence_order", prompt, shuffled, expected };
    }
    default:
      return malformed(i, `unknown kind ${JSON.stringify(raw.kind)}`);
  }
}

function malformed(i: number, why: string): never {
  throw new Error(`Level-test item ${i}: ${why}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Trimmed non-empty string, or null. */
function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

/** An array of non-empty strings, or null if it is anything else. */
function texts(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const list = value.map(text);
  return list.every((s): s is string => s !== null) ? list : null;
}

/** Optional alternative answers: keeps the non-empty strings, if any. */
function acceptable(value: unknown): { acceptable?: string[] } {
  const list = Array.isArray(value)
    ? value.map(text).filter((s): s is string => s !== null)
    : [];
  return list.length > 0 ? { acceptable: list } : {};
}
