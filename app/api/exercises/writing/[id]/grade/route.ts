import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { isCefrLevel, type CefrLevel } from "@/lib/cefr";
import { getAnthropicClient, CLAUDE_MODEL } from "@/lib/ai/anthropic";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";
import { parseLooseJson } from "@/lib/ai/jsonParse";
import {
  buildWritingGraderPrompt,
  type WritingPromptContent,
  type WritingFeedback,
} from "@/lib/ai/prompts/writingPrompts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface GradeBody {
  text: string;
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
  if (!body.text?.trim()) {
    return Response.json({ error: "text is required" }, { status: 400 });
  }

  const exercise = await prisma.exercise.findFirst({
    where: { id, userId: user.id, type: "writing" },
  });
  if (!exercise) {
    return Response.json({ error: "Exercise not found" }, { status: 404 });
  }

  let content: WritingPromptContent;
  try {
    content = JSON.parse(exercise.content) as WritingPromptContent;
  } catch {
    return Response.json({ error: "Stored exercise is corrupted" }, { status: 500 });
  }

  const level: CefrLevel = isCefrLevel(exercise.cefrLevel) ? exercise.cefrLevel : "A2";

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let feedback: WritingFeedback;
  try {
    // Writing grading is the only place where Opus pays off — nuance matters.
    const result = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 1800,
      messages: [
        {
          role: "user",
          content: buildWritingGraderPrompt({
            level,
            promptText: content.prompt,
            userText: body.text,
            minWords: content.minWords,
            maxWords: content.maxWords,
          }),
        },
      ],
    });
    const text = result.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { text: string }).text)
      .join("");
    feedback = parseJson(text);
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Grading failed" },
      { status: 502 }
    );
  }

  await prisma.exerciseAttempt.create({
    data: {
      exerciseId: exercise.id,
      result: JSON.stringify({ text: body.text, ...feedback }),
    },
  });

  return Response.json({ feedback });
}

function parseJson(raw: string): WritingFeedback {
  const parsed = parseLooseJson<WritingFeedback>(raw);
  if (
    !parsed ||
    typeof parsed.overallScore !== "number" ||
    !parsed.scores ||
    !Array.isArray(parsed.issues)
  ) {
    throw new Error("Writing grader returned an unexpected shape");
  }
  return parsed as WritingFeedback;
}
