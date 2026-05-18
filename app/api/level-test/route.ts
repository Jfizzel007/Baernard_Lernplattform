import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { isCefrLevel } from "@/lib/cefr";
import { getAnthropicClient, CLAUDE_MODEL } from "@/lib/ai/anthropic";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";
import { parseLooseJson } from "@/lib/ai/jsonParse";
import {
  buildLevelTestGeneratorPrompt,
  type LevelTestContent,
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
    const result = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 2400,
      messages: [
        {
          role: "user",
          content: buildLevelTestGeneratorPrompt({ level }),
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

  const test = await prisma.levelTest.create({
    data: {
      userId: user.id,
      cefrLevel: level,
      content: JSON.stringify(content),
    },
  });

  return Response.json({ test: { ...test, content } });
}

function parseJson(raw: string): LevelTestContent {
  const parsed = parseLooseJson<LevelTestContent>(raw);
  if (
    !parsed ||
    !Array.isArray(parsed.items) ||
    typeof parsed.passThreshold !== "number"
  ) {
    throw new Error("Level-test generator returned an unexpected shape");
  }
  return parsed as LevelTestContent;
}
