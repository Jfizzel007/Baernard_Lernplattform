import type { CefrLevel } from "@/lib/cefr";
import type { ClozeSentence } from "./clozeGeneratorPrompt";
import { BRITISH_ENGLISH_RULE } from "./shared";

export interface BlankResult {
  /** The user's submitted answer for this blank. */
  userAnswer: string;
  /** True if accepted (exact, alternative, or close-enough variant). */
  correct: boolean;
  /** What the canonical correct answer is (for display). */
  expected: string;
  /** Friendly one-line feedback in the user's native language. */
  feedback: string;
}

export interface GradeResult {
  perBlank: BlankResult[];
  /** Overall score 0..1. */
  score: number;
  /** Encouraging summary in the user's native language (1 sentence). */
  summary: string;
}

export function buildClozeGraderPrompt(args: {
  level: CefrLevel;
  sentences: ClozeSentence[];
  userAnswers: string[][];
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  const items = args.sentences.map((s, i) => ({
    index: i,
    text: s.text,
    expected: s.blanks.map((b) => b.answer),
    acceptable: s.blanks.map((b) => b.acceptable ?? []),
    userAnswer: args.userAnswers[i] ?? [],
    translation: s.translation,
  }));

  return `You are a kind, precise English tutor grading a cloze (fill-in-blank) exercise.
Learner CEFR level: ${args.level}. Native language: ${native}.

For each item below, decide whether the learner's answer for each blank is correct. Be lenient about:
- capitalization, punctuation, and obvious typos
- accepted alternative forms
- acceptable synonyms that fit the sentence

Be strict about:
- wrong tense / wrong word class / wrong meaning
- spelling errors that change the word

${BRITISH_ENGLISH_RULE}

Items (JSON):
${JSON.stringify(items, null, 2)}

Output STRICT JSON only (no markdown, no commentary) with this shape:
{
  "perBlank": [
    {
      "userAnswer": "go",
      "correct": true,
      "expected": "go",
      "feedback": "${native} one-liner — confirm or briefly explain the mistake. Be friendly."
    }
    /* ...one per blank, in the same order as the items list above (flatten if multiple blanks per sentence) */
  ],
  "score": 0.8,
  "summary": "${native} encouraging one-sentence summary."
}

JSON-FORMATTING RULES (very important — your output goes through JSON.parse):
- Use ONLY ASCII straight double-quotes (") around keys and string values. Never typographic / smart quotes (“ ” „ ‟ ‘ ’).
- Inside a string value, any double-quote must be escaped as \\".
- No trailing commas. No comments in the actual output.
- The whole output must be a single JSON object — nothing before or after it.

Content rules:
- "perBlank" length MUST equal the total number of blanks across all items.
- "score" = correct / total, between 0 and 1.
- Feedback in ${native} — short, friendly, useful. If correct, a brief affirmation like "Genau!" is fine.
- Avoid embedding free quotes in feedback. Prefer paraphrasing over direct quoting; or use single quotes 'like this'.`;
}
