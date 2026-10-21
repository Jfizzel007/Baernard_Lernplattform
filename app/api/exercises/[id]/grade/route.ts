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
  buildClozeGraderPrompt,
  type GradeResult,
} from "@/lib/ai/prompts/clozeGraderPrompt";
import type { ClozeExerciseContent } from "@/lib/ai/prompts/clozeGeneratorPrompt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface GradeBody {
  // Per-sentence list of user answers (one entry per blank in that sentence).
  // Length MUST match the number of sentences in the exercise.
  answers: string[][];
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

  const exercise = await prisma.exercise.findFirst({
    where: { id, userId: user.id, type: "cloze" },
  });
  if (!exercise) {
    return Response.json({ error: "Exercise not found" }, { status: 404 });
  }

  let content: ClozeExerciseContent;
  try {
    content = JSON.parse(exercise.content) as ClozeExerciseContent;
  } catch {
    return Response.json({ error: "Stored exercise is corrupted" }, { status: 500 });
  }

  // Normalise answers defensively: pad missing rows, coerce non-arrays into
  // empty arrays, and pad each row so it matches blanks.length. This means a
  // partially-typed submission (or a malformed client payload) still grades
  // cleanly instead of erroring out at the API boundary.
  const normalisedAnswers: string[][] = content.sentences.map((sentence, i) => {
    const row = body.answers[i];
    const blankCount = sentence.blanks.length;
    if (!Array.isArray(row)) return new Array(blankCount).fill("");
    const out = new Array<string>(blankCount).fill("");
    for (let j = 0; j < blankCount; j++) {
      out[j] = typeof row[j] === "string" ? row[j] : "";
    }
    return out;
  });
  // Only these normalised answers reach Claude and the stored attempt, so the
  // cap applies to them. A blank holds a word or short phrase.
  if (normalisedAnswers.some((row) => row.some((a) => exceeds(a, LIMITS.answer)))) {
    return tooLong("answer", LIMITS.answer);
  }
  const totalBlanks = content.sentences.reduce((n, s) => n + s.blanks.length, 0);

  const level: CefrLevel = isCefrLevel(exercise.cefrLevel)
    ? exercise.cefrLevel
    : "A2";

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let grade: GradeResult;
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_FAST_MODEL,
      max_tokens: 2048,
      messages: [
        {
          role: "user",
          content: buildClozeGraderPrompt({
            level,
            sentences: content.sentences,
            userAnswers: normalisedAnswers,
          }),
        },
      ],
    });
    const text = messageText(result, "exercises/[id]/grade");
    grade = parseJson(text);
  } catch (err) {
    return apiError("exercises/[id]/grade", err, "Grading failed", 502);
  }

  // Normalise grade.perBlank too — pad missing entries with placeholder
  // results so the client never indexes into undefined. Happens when the
  // model miscounts the blanks (a reply cut off at max_tokens is already
  // rejected by messageText above).
  if (grade.perBlank.length < totalBlanks) {
    const flatExpected: string[] = [];
    const flatUser: string[] = [];
    content.sentences.forEach((s, i) => {
      s.blanks.forEach((b, j) => {
        flatExpected.push(b.answer);
        flatUser.push(normalisedAnswers[i][j] ?? "");
      });
    });
    while (grade.perBlank.length < totalBlanks) {
      const idx = grade.perBlank.length;
      grade.perBlank.push({
        userAnswer: flatUser[idx] ?? "",
        correct: false,
        expected: flatExpected[idx] ?? "",
        feedback: "(Auswertung war unvollständig — bitte erneut versuchen)",
      });
    }
  }

  await prisma.exerciseAttempt.create({
    data: {
      exerciseId: exercise.id,
      result: JSON.stringify({ answers: normalisedAnswers, ...grade }),
    },
  });

  return Response.json({ grade });
}

function parseJson(raw: string): GradeResult {
  const parsed = parseLooseJson<GradeResult>(raw);
  if (!parsed || !Array.isArray(parsed.perBlank) || typeof parsed.score !== "number") {
    throw new Error("Grader returned an unexpected shape");
  }
  // Keep `score` finite — guard against NaN slipping through `typeof === "number"`.
  if (!Number.isFinite(parsed.score)) parsed.score = 0;
  return parsed;
}
