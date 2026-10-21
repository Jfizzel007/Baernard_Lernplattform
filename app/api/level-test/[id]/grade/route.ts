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
import { LIMITS, isAcceptableAnswers } from "@/lib/api/limits";
import {
  buildLevelTestGraderPrompt,
  LEVEL_TEST_PASS_THRESHOLD,
  type ItemResult,
  type LevelTestGrade,
  type LevelTestGraderOutput,
} from "@/lib/ai/prompts/levelTestPrompts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface GradeBody {
  // One string answer per item, in the same order as the items.
  // For multiple_choice, the string is the 0-based index of the chosen
  // option ("" when skipped) — what LevelTestPlayer sends.
  answers?: unknown;
}

// A stored item, read leniently: rows saved before the generator output was
// validated may lack optional fields and must stay gradable.
type StoredItem = Record<string, unknown>;

export async function POST(req: NextRequest, ctx: RouteContext) {
  const { id } = await ctx.params;
  const user = await requireUser();
  if (!user) return unauthorized();
  const limited = rateLimit(user.id);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);
  let body: GradeBody | null;
  try {
    body = (await req.json()) as GradeBody | null;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const answers = body?.answers;
  // Caps the payload before it reaches the DB or the prompt.
  if (!isAcceptableAnswers(answers)) {
    // Right shape but over a cap → 413; wrong shape → 400.
    return stringArray(answers)
      ? Response.json(
          { error: `at most ${LIMITS.answerCount} answers of ${LIMITS.answer} characters each` },
          { status: 413 }
        )
      : Response.json({ error: "answers must be an array of strings" }, { status: 400 });
  }

  const test = await prisma.levelTest.findFirst({
    where: { id, userId: user.id },
  });
  if (!test) {
    return Response.json({ error: "Test not found" }, { status: 404 });
  }

  const items = storedItems(test.content);
  if (!items) {
    return Response.json({ error: "Stored test is corrupted" }, { status: 500 });
  }
  if (answers.length !== items.length) {
    return Response.json(
      {
        error: `expected ${items.length} answers, got ${answers.length}`,
      },
      { status: 400 }
    );
  }

  const level: CefrLevel = isCefrLevel(test.cefrLevel) ? test.cefrLevel : "A1";

  // Multiple choice has a stored answer key, so code grades it; the model
  // only judges the free-text items (the results without `choice`).
  const graded = items.map((item, index) => gradeInCode(item, index, answers[index]));
  const open = graded.filter((r) => !r.choice);

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let output: LevelTestGraderOutput;
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      // ~13 one-line verdicts plus the summary need ~1–1.5k tokens.
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: buildLevelTestGraderPrompt({
            level,
            toGrade: open.map(({ index, userAnswer }) => ({ index, item: items[index], userAnswer })),
            alreadyGraded: graded
              .filter((r) => r.choice)
              .map((r) => ({
                index: r.index,
                prompt: str(items[r.index].prompt),
                userAnswer: r.userAnswer,
                expected: r.expected,
                correct: r.correct,
              })),
          }),
        },
      ],
    });
    const text = messageText(result, "level-test/[id]/grade");
    output = parseGraderOutput(text, open.map((r) => r.index));
  } catch (err) {
    return apiError("level-test/[id]/grade", err, "Grading failed", 502);
  }

  // parseGraderOutput guarantees exactly one verdict per open item.
  const verdicts = new Map(output.perItem.map((v) => [v.index, v]));
  const perItem: ItemResult[] = graded.map((r) => {
    const verdict = verdicts.get(r.index);
    if (!verdict) return r;
    const correct = settle(items[r.index], r.userAnswer, verdict.correct);
    return { ...r, correct, feedback: verdict.feedback };
  });
  // Score and verdict come from the per-item results and the fixed
  // threshold — never from the model (or a threshold stored by it).
  const score = perItem.filter((r) => r.correct).length / perItem.length;
  const passed = score >= LEVEL_TEST_PASS_THRESHOLD;
  const grade: LevelTestGrade = {
    perItem,
    score,
    passed,
    passThreshold: LEVEL_TEST_PASS_THRESHOLD,
    summary: output.summary,
    strengths: output.strengths,
    weaknesses: output.weaknesses,
  };

  await prisma.$transaction(async (tx) => {
    await tx.levelTestAttempt.create({
      data: {
        testId: test.id,
        result: JSON.stringify({ answers, ...grade }),
        score,
        passed,
      },
    });
    if (passed) {
      // Upsert the achievement so re-passing doesn't lower the existing best score.
      const existing = await tx.levelAchievement.findUnique({
        where: { userId_cefrLevel: { userId: user.id, cefrLevel: level } },
      });
      if (!existing) {
        await tx.levelAchievement.create({
          data: { userId: user.id, cefrLevel: level, score },
        });
      } else if (score > existing.score) {
        await tx.levelAchievement.update({
          where: { id: existing.id },
          data: { score, passedAt: new Date() },
        });
      }
    }
  });

  return Response.json({ grade });
}

/** The stored items, or null when the row has no usable item list. */
function storedItems(raw: string): StoredItem[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const items: unknown = isRecord(parsed) ? parsed.items : undefined;
  if (!Array.isArray(items) || items.length === 0) return null;
  const list: unknown[] = items;
  return list.every(isRecord) ? list : null;
}

/**
 * Grades what code can grade. A multiple-choice item with a usable answer
 * key is decided here from the chosen option index; any other item gets a
 * placeholder (no `choice`) that the model's verdict replaces.
 */
function gradeInCode(item: StoredItem, index: number, answer: string): ItemResult {
  const options = item.kind === "multiple_choice" ? stringArray(item.options) : null;
  const chosen = options ? chosenOption(answer, options.length) : null;
  const key = typeof item.expectedIndex === "number" ? item.expectedIndex : -1;
  if (options && Number.isInteger(key) && key >= 0 && key < options.length) {
    return {
      index,
      correct: chosen === key,
      userAnswer: chosen === null ? "" : options[chosen],
      expected: options[key],
      feedback: str(item.explanation),
      choice: { chosen, expected: key },
    };
  }
  return {
    index,
    correct: false,
    // A choice item without a usable key still sends the option text, not "1".
    userAnswer: options && chosen !== null ? options[chosen] : answer,
    expected: str(item.expected),
    feedback: "",
  };
}

/** The 0-based option index LevelTestPlayer sends, or null (skipped/invalid). */
function chosenOption(answer: string, optionCount: number): number | null {
  const trimmed = answer.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const i = Number(trimmed);
  return i < optionCount ? i : null;
}

/**
 * The model's verdict on a free-text answer, overruled where code is sure:
 * a blank answer is never correct, and one matching the stored answer (or an
 * accepted alternative) up to case, punctuation and spacing always is.
 */
function settle(item: StoredItem, answer: string, modelSays: boolean): boolean {
  const given = normalise(answer);
  if (!given) return false;
  const keys = [str(item.expected), ...(stringArray(item.acceptable) ?? [])];
  return keys.some((k) => k !== "" && normalise(k) === given) || modelSays;
}

// Apostrophes are kept on purpose: its/it's or were/we're are exactly the
// kind of error a level test has to catch.
function normalise(s: string): string {
  return s
    .toLowerCase()
    .replace(/[‘’`´]/g, "'")
    .replace(/[.,!?;:"“”„]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Checks the model's verdicts against the items it was asked to judge:
 * exactly one per item, in order, echoing each index, with a boolean
 * `correct`. A misaligned list would grade the wrong answers → 502.
 */
function parseGraderOutput(raw: string, indices: number[]): LevelTestGraderOutput {
  const parsed = parseLooseJson<unknown>(raw);
  const list: unknown = isRecord(parsed) ? parsed.perItem : undefined;
  if (!isRecord(parsed) || !Array.isArray(list) || list.length !== indices.length) {
    throw new Error(
      `Grader returned ${Array.isArray(list) ? list.length : "no"} verdicts for ${indices.length} items`
    );
  }
  const entries: unknown[] = list;
  const perItem = entries.map((entry, k) => {
    const feedback = isRecord(entry) ? (entry.feedback ?? "") : null;
    if (
      !isRecord(entry) ||
      entry.index !== indices[k] ||
      typeof entry.correct !== "boolean" ||
      typeof feedback !== "string"
    ) {
      throw new Error(`Grader verdict ${k} is malformed`);
    }
    return { index: indices[k], correct: entry.correct, feedback };
  });
  return {
    perItem,
    summary: str(parsed.summary),
    strengths: stringArray(parsed.strengths) ?? [],
    weaknesses: stringArray(parsed.weaknesses) ?? [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** The array if every entry is a string, else null. */
function stringArray(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const list: unknown[] = value;
  return list.every((v): v is string => typeof v === "string") ? list : null;
}
