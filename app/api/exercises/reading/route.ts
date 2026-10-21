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
  buildReadingGeneratorPrompt,
  type ReadingExerciseContent,
  type ReadingQuestion,
} from "@/lib/ai/prompts/readingPrompts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CreateBody {
  level?: string;
  topic?: string;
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
    /* empty ok */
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
  let content: ReadingExerciseContent;
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_FAST_MODEL,
      // A C2 passage (up to ~320 words) plus its German translation alone
      // needs ~1.2k tokens — the old 1100 cut those off mid-JSON.
      max_tokens: 2048,
      messages: [
        {
          role: "user",
          content: buildReadingGeneratorPrompt({ level, topic: body.topic }),
        },
      ],
    });
    const text = messageText(result, "exercises/reading");
    content = parseLooseJson<ReadingExerciseContent>(text);
    if (
      !content ||
      typeof content.passage !== "string" ||
      !content.passage.trim() ||
      !Array.isArray(content.questions) ||
      content.questions.length === 0 ||
      !content.questions.every(isQuestion)
    ) {
      throw new Error("Reading generator returned an unexpected shape");
    }
  } catch (err) {
    return apiError("exercises/reading", err, "Generation failed", 502);
  }

  const exercise = await prisma.exercise.create({
    data: {
      userId: user.id,
      type: "reading",
      cefrLevel: level,
      topic: body.topic ?? null,
      content: JSON.stringify(content),
    },
  });
  return Response.json({ exercise: { ...exercise, content } });
}

/** A question needs a prompt to show and an expected answer to grade against. */
function isQuestion(q: unknown): boolean {
  return (
    !!q &&
    typeof (q as ReadingQuestion).prompt === "string" &&
    typeof (q as ReadingQuestion).expected === "string"
  );
}
