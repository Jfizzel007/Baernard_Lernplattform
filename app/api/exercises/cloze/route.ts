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
  buildClozeGeneratorPrompt,
  type ClozeBlank,
  type ClozeExerciseContent,
  type ClozeSentence,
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
  const rejected = checkPromptInputs(body);
  if (rejected) return rejected;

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
      max_tokens: 2048,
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
    const text = messageText(result, "cloze-gen");
    content = parseJson(text);
  } catch (err) {
    return apiError("cloze-gen", err, "Generation failed", 502);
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

/**
 * Bounds everything that is interpolated into the prompt (`topic` is also
 * stored). The UI sends a short typed topic, a grammar-reference title and
 * explanation (≤ ~150 chars) and at most 15 focus words — far below these.
 */
function checkPromptInputs(body: CreateBody): Response | null {
  const { topic, grammarFocus, focusWords } = body;
  if (topic != null && typeof topic !== "string") {
    return Response.json({ error: "topic must be a string" }, { status: 400 });
  }
  if (exceeds(topic, LIMITS.promptField)) return tooLong("topic", LIMITS.promptField);
  if (
    grammarFocus != null &&
    (typeof grammarFocus.title !== "string" || typeof grammarFocus.explanation !== "string")
  ) {
    return Response.json(
      { error: "grammarFocus needs a title and an explanation" },
      { status: 400 }
    );
  }
  if (
    exceeds(grammarFocus?.title, LIMITS.promptField) ||
    exceeds(grammarFocus?.explanation, LIMITS.promptField)
  ) {
    return tooLong("grammarFocus", LIMITS.promptField);
  }
  if (focusWords != null && !Array.isArray(focusWords)) {
    return Response.json({ error: "focusWords must be an array" }, { status: 400 });
  }
  if (
    focusWords &&
    (focusWords.length > LIMITS.focusWordCount ||
      !focusWords.every((w) => typeof w === "string" && w.length <= LIMITS.vocabWord))
  ) {
    return Response.json(
      {
        error: `focusWords must be at most ${LIMITS.focusWordCount} strings of ${LIMITS.vocabWord} characters`,
      },
      { status: 413 }
    );
  }
  return null;
}

function parseJson(raw: string): ClozeExerciseContent {
  const parsed = parseLooseJson<ClozeExerciseContent>(raw);
  if (
    !parsed ||
    !Array.isArray(parsed.sentences) ||
    parsed.sentences.length === 0 ||
    !parsed.sentences.every(isPlayableSentence)
  ) {
    throw new Error("Cloze generator returned an unexpected shape");
  }
  return parsed;
}

/**
 * The player splits `text` on "___", sizes each input from `blank.answer` and
 * renders `blank.options` as a <select>; the grader reads `blanks` too. A
 * sentence missing any of those — or a multiple-choice blank whose options
 * don't contain the answer — can't be played, so it must not be stored.
 */
function isPlayableSentence(s: unknown): boolean {
  const { text, blanks } = (s ?? {}) as Partial<ClozeSentence>;
  return (
    typeof text === "string" &&
    !!text.trim() &&
    Array.isArray(blanks) &&
    blanks.length > 0 &&
    blanks.every(isPlayableBlank)
  );
}

function isPlayableBlank(b: unknown): boolean {
  const { answer, options } = (b ?? {}) as Partial<ClozeBlank>;
  if (typeof answer !== "string" || !answer.trim()) return false;
  if (options == null) return true;
  const wanted = answer.trim().toLowerCase();
  return (
    Array.isArray(options) &&
    options.every((o) => typeof o === "string") &&
    options.some((o) => o.trim().toLowerCase() === wanted)
  );
}
