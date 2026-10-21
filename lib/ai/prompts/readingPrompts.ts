import type { CefrLevel } from "@/lib/cefr";
import { syllabusForPrompt } from "@/lib/cefrSyllabus";
import { BRITISH_ENGLISH_RULE } from "./shared";

export interface ReadingQuestion {
  prompt: string;
  expected: string;
  acceptable?: string[];
}

export interface ReadingExerciseContent {
  cefrLevel: CefrLevel;
  topic: string;
  passage: string;
  translation: string;
  questions: ReadingQuestion[];
}

export function buildReadingGeneratorPrompt(args: {
  level: CefrLevel;
  topic?: string;
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  const topic = args.topic ?? "everyday life";
  const range = wordRangeFor(args.level);
  return `You are designing an English reading-comprehension exercise for a CEFR ${args.level} learner whose native language is ${native}.

${syllabusForPrompt(args.level)}

Generate ONE short passage (${range} words) on the topic "${topic}", strictly at level ${args.level}. The passage should reward attentive reading: contain at least one date, name, number, or specific detail that the questions will probe.

Then 3 short comprehension questions in English, each with a single short expected answer (1–4 words).

${BRITISH_ENGLISH_RULE}

Output STRICT JSON only (no markdown, no commentary):
{
  "cefrLevel": "${args.level}",
  "topic": "${topic}",
  "passage": "Short, natural English passage suitable for level ${args.level}…",
  "translation": "${native} translation of the entire passage.",
  "questions": [
    { "prompt": "Where does Anna work?", "expected": "in a hospital", "acceptable": ["at a hospital"] }
  ]
}

Rules:
- Stay strictly within level ${args.level}.
- Every question must be answerable from the passage alone.
- "expected" is the SHORTEST natural answer.`;
}

function wordRangeFor(level: CefrLevel): string {
  switch (level) {
    case "A1": return "30–60";
    case "A2": return "60–100";
    case "B1": return "100–150";
    case "B2": return "140–200";
    case "C1": return "180–260";
    case "C2": return "220–320";
  }
}

export interface ReadingQuestionResult {
  index: number;
  correct: boolean;
  userAnswer: string;
  expected: string;
  feedback: string;
}

export interface ReadingGrade {
  perQuestion: ReadingQuestionResult[];
  score: number;
  summary: string;
}

export function buildReadingGraderPrompt(args: {
  level: CefrLevel;
  passage: string;
  questions: ReadingQuestion[];
  userAnswers: string[];
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  const items = args.questions.map((q, i) => ({
    index: i,
    prompt: q.prompt,
    expected: q.expected,
    acceptable: q.acceptable ?? [],
    userAnswer: args.userAnswers[i] ?? "",
  }));
  return `You are grading a reading-comprehension exercise for a CEFR ${args.level} learner. Native language: ${native}.

Be lenient about: capitalization, punctuation, articles, slight rewording that preserves meaning.
Be strict about: wrong meaning, wrong fact, missing details.

${BRITISH_ENGLISH_RULE}

Passage:
"""
${args.passage}
"""

Questions + answers:
${JSON.stringify(items, null, 2)}

Output STRICT JSON only:
{
  "perQuestion": [
    { "index": 0, "correct": true, "userAnswer": "…", "expected": "…", "feedback": "${native} one-liner" }
  ],
  "score": 0.66,
  "summary": "${native} encouraging one-sentence summary."
}`;
}
