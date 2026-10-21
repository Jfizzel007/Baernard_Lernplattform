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
import { LIMITS, isAcceptableAnswers } from "@/lib/api/limits";
import {
  buildReadingGraderPrompt,
  type ReadingExerciseContent,
  type ReadingGrade,
} from "@/lib/ai/prompts/readingPrompts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface GradeBody {
  answers: string[];
}

export async function POST(req: NextRequest, ctx: RouteContext) {
  const { id } = await ctx.params;
  const user = await requireUser();
  if (!user) return unauthorized();
  const limited = rateLimit(user.id);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);
  let body: GradeBody;
  try {
    body = (await req.json()) as GradeBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!Array.isArray(body.answers)) {
    return Response.json({ error: "answers must be an array" }, { status: 400 });
  }
  // The answers go into the prompt and are stored verbatim with the attempt.
  if (!isAcceptableAnswers(body.answers)) {
    return Response.json(
      { error: `answers must be at most ${LIMITS.answerCount} strings of ${LIMITS.answer} characters` },
      { status: 413 }
    );
  }

  const exercise = await prisma.exercise.findFirst({
    where: { id, userId: user.id, type: "reading" },
  });
  if (!exercise) {
    return Response.json({ error: "Exercise not found" }, { status: 404 });
  }
  let content: ReadingExerciseContent;
  try {
    content = JSON.parse(exercise.content) as ReadingExerciseContent;
  } catch {
    return Response.json({ error: "Stored exercise is corrupted" }, { status: 500 });
  }

  const level: CefrLevel = isCefrLevel(exercise.cefrLevel) ? exercise.cefrLevel : "A2";

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let grade: ReadingGrade;
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_FAST_MODEL,
      max_tokens: 2048,
      messages: [
        {
          role: "user",
          content: buildReadingGraderPrompt({
            level,
            passage: content.passage,
            questions: content.questions,
            userAnswers: body.answers,
          }),
        },
      ],
    });
    const text = messageText(result, "exercises/reading/[id]/grade");
    grade = parseLooseJson<ReadingGrade>(text);
    if (!Array.isArray(grade.perQuestion) || typeof grade.score !== "number") {
      throw new Error("Reading grader returned an unexpected shape");
    }
  } catch (err) {
    return apiError("exercises/reading/[id]/grade", err, "Grading failed", 502);
  }

  await prisma.exerciseAttempt.create({
    data: {
      exerciseId: exercise.id,
      result: JSON.stringify({ answers: body.answers, ...grade }),
    },
  });

  return Response.json({ grade });
}
