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
  buildTranslationGrader,
  type TranslationContent,
  type TranslationGradeResult,
} from "@/lib/ai/prompts/translationPrompts";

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
  // One translated sentence per item (≤ 8). They go into the prompt and are
  // stored verbatim with the attempt.
  if (!isAcceptableAnswers(body.answers)) {
    return Response.json(
      { error: `answers must be at most ${LIMITS.answerCount} strings of ${LIMITS.answer} characters` },
      { status: 413 }
    );
  }

  const exercise = await prisma.exercise.findFirst({
    where: { id, userId: user.id, type: "translation" },
  });
  if (!exercise) {
    return Response.json({ error: "Exercise not found" }, { status: 404 });
  }

  let content: TranslationContent;
  try {
    content = JSON.parse(exercise.content) as TranslationContent;
  } catch {
    return Response.json({ error: "Stored exercise is corrupted" }, { status: 500 });
  }

  const level: CefrLevel = isCefrLevel(exercise.cefrLevel) ? exercise.cefrLevel : "A2";

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let grade: TranslationGradeResult;
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_FAST_MODEL,
      // Per item: echo + feedback + an improved version — 8 long C1/C2
      // sentences outgrew the old 1500.
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: buildTranslationGrader({
            level,
            items: content.items,
            userAnswers: body.answers,
          }),
        },
      ],
    });
    const text = messageText(result, "exercises/translation/[id]/grade");
    grade = parseJson(text);
  } catch (err) {
    return apiError("exercises/translation/[id]/grade", err, "Grading failed", 502);
  }

  await prisma.exerciseAttempt.create({
    data: {
      exerciseId: exercise.id,
      result: JSON.stringify({ answers: body.answers, ...grade }),
    },
  });

  return Response.json({ grade });
}

function parseJson(raw: string): TranslationGradeResult {
  const parsed = parseLooseJson<TranslationGradeResult>(raw);
  if (
    !parsed ||
    !Array.isArray(parsed.perItem) ||
    typeof parsed.overallScore !== "number"
  ) {
    throw new Error("Translation grader returned an unexpected shape");
  }
  return parsed as TranslationGradeResult;
}
