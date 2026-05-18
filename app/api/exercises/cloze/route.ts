import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { isCefrLevel, type CefrLevel } from "@/lib/cefr";
import { getAnthropicClient, CLAUDE_FAST_MODEL } from "@/lib/ai/anthropic";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";
import { parseLooseJson } from "@/lib/ai/jsonParse";
import {
  buildClozeGeneratorPrompt,
  type ClozeExerciseContent,
} from "@/lib/ai/prompts/clozeGeneratorPrompt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CreateBody {
  level?: string;
  topic?: string;
  count?: number;
  focusWords?: string[];
  multipleChoice?: boolean;
  grammarFocus?: { title: string; explanation: string };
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
    /* empty body is fine */
  }

  const level: CefrLevel = isCefrLevel(body.level)
    ? body.level
    : isCefrLevel(user.cefrLevel)
      ? user.cefrLevel
      : "A2";
  const count = clamp(body.count ?? 5, 3, 8);

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let content: ClozeExerciseContent;
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_FAST_MODEL,
      max_tokens: 900,
      messages: [
        {
          role: "user",
          content: buildClozeGeneratorPrompt({
            level,
            topic: body.topic,
            count,
            focusWords: body.focusWords,
            multipleChoice: body.multipleChoice,
            grammarFocus: body.grammarFocus,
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
      type: "cloze",
      cefrLevel: level,
      topic: body.topic ?? null,
      content: JSON.stringify(content),
    },
  });

  return Response.json({ exercise: { ...exercise, content } });
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function parseJson(raw: string): ClozeExerciseContent {
  const parsed = parseLooseJson<ClozeExerciseContent>(raw);
  if (!parsed || !Array.isArray(parsed.sentences)) {
    throw new Error("Cloze generator returned an unexpected shape");
  }
  return parsed;
}
