import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { isCefrLevel, type CefrLevel } from "@/lib/cefr";
import { getAnthropicClient, CLAUDE_MODEL } from "@/lib/ai/anthropic";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";
import { parseLooseJson } from "@/lib/ai/jsonParse";
import {
  buildLevelTestGraderPrompt,
  type LevelTestContent,
  type LevelTestGrade,
} from "@/lib/ai/prompts/levelTestPrompts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface GradeBody {
  // One string answer per item, in the same order as the items.
  // For multiple_choice, the string is the chosen option text or its index.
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

  const test = await prisma.levelTest.findFirst({
    where: { id, userId: user.id },
  });
  if (!test) {
    return Response.json({ error: "Test not found" }, { status: 404 });
  }

  let content: LevelTestContent;
  try {
    content = JSON.parse(test.content) as LevelTestContent;
  } catch {
    return Response.json({ error: "Stored test is corrupted" }, { status: 500 });
  }
  if (body.answers.length !== content.items.length) {
    return Response.json(
      {
        error: `expected ${content.items.length} answers, got ${body.answers.length}`,
      },
      { status: 400 }
    );
  }

  const level: CefrLevel = isCefrLevel(test.cefrLevel) ? test.cefrLevel : "A1";

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let grade: LevelTestGrade;
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 2400,
      messages: [
        {
          role: "user",
          content: buildLevelTestGraderPrompt({
            level,
            passThreshold: content.passThreshold,
            items: content.items,
            userAnswers: body.answers,
          }),
        },
      ],
    });
    const text = result.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { text: string }).text)
      .join("");
    grade = parseJson(text);
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Grading failed" },
      { status: 502 }
    );
  }

  const passed = grade.score >= content.passThreshold;

  await prisma.$transaction(async (tx) => {
    await tx.levelTestAttempt.create({
      data: {
        testId: test.id,
        result: JSON.stringify({ answers: body.answers, ...grade, passed }),
        score: grade.score,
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
          data: { userId: user.id, cefrLevel: level, score: grade.score },
        });
      } else if (grade.score > existing.score) {
        await tx.levelAchievement.update({
          where: { id: existing.id },
          data: { score: grade.score, passedAt: new Date() },
        });
      }
    }
  });

  return Response.json({ grade: { ...grade, passed } });
}

function parseJson(raw: string): LevelTestGrade {
  const parsed = parseLooseJson<LevelTestGrade>(raw);
  if (!parsed || !Array.isArray(parsed.perItem) || typeof parsed.score !== "number") {
    throw new Error("Grader returned an unexpected shape");
  }
  return parsed as LevelTestGrade;
}
