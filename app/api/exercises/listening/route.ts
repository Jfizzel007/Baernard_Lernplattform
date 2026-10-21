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
  buildListeningGeneratorPrompt,
  type ListeningExerciseContent,
  type ListeningQuestion,
} from "@/lib/ai/prompts/listeningPrompts";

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
    /* empty body ok */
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
  let content: ListeningExerciseContent;
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_FAST_MODEL,
      max_tokens: 2048,
      messages: [
        {
          role: "user",
          content: buildListeningGeneratorPrompt({ level, topic: body.topic }),
        },
      ],
    });
    const text = messageText(result, "exercises/listening");
    content = parseJson(text);
  } catch (err) {
    return apiError("exercises/listening", err, "Generation failed", 502);
  }

  const exercise = await prisma.exercise.create({
    data: {
      userId: user.id,
      type: "listening",
      cefrLevel: level,
      topic: body.topic ?? null,
      content: JSON.stringify(content),
    },
  });

  return Response.json({ exercise: { ...exercise, content } });
}

function parseJson(raw: string): ListeningExerciseContent {
  const parsed = parseLooseJson<ListeningExerciseContent>(raw);
  if (
    !parsed ||
    typeof parsed.passage !== "string" ||
    !parsed.passage.trim() ||
    !Array.isArray(parsed.questions) ||
    parsed.questions.length === 0 ||
    !parsed.questions.every(isQuestion)
  ) {
    throw new Error("Listening generator returned an unexpected shape");
  }
  return parsed as ListeningExerciseContent;
}

/** A question needs a prompt to show and an expected answer to grade against. */
function isQuestion(q: unknown): boolean {
  return (
    !!q &&
    typeof (q as ListeningQuestion).prompt === "string" &&
    typeof (q as ListeningQuestion).expected === "string"
  );
}
