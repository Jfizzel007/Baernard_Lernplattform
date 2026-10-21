import type { CefrLevel } from "@/lib/cefr";
import { syllabusForPrompt } from "@/lib/cefrSyllabus";
import { BRITISH_ENGLISH_RULE } from "./shared";

export interface ListeningQuestion {
  prompt: string;            // English question
  expected: string;          // expected answer (short text)
  acceptable?: string[];
}

export interface ListeningExerciseContent {
  cefrLevel: CefrLevel;
  topic: string;
  passage: string;           // 60–120 word English passage at level
  translation: string;       // native-language translation of the passage (revealed after answers)
  questions: ListeningQuestion[];
}

export function buildListeningGeneratorPrompt(args: {
  level: CefrLevel;
  topic?: string;
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  const topic = args.topic ?? "everyday life";
  const wordRange = wordRangeFor(args.level);
  return `You are designing an English listening exercise for a learner at CEFR level ${args.level} whose native language is ${native}.

${syllabusForPrompt(args.level)}

Generate ONE short passage (${wordRange} words) on the topic "${topic}", strictly at level ${args.level}.
Then 3 short comprehension questions in English, each with a single short expected answer (1–4 words).

${BRITISH_ENGLISH_RULE}

Output STRICT JSON only — no markdown, no commentary:
{
  "cefrLevel": "${args.level}",
  "topic": "${topic}",
  "passage": "Short, natural English passage suitable for level ${args.level}…",
  "translation": "${native} translation of the entire passage.",
  "questions": [
    { "prompt": "What did the speaker do at the weekend?", "expected": "went hiking", "acceptable": ["went on a hike"] },
    { "prompt": "Who was with them?", "expected": "her brother" },
    { "prompt": "How did they feel afterwards?", "expected": "tired" }
  ]
}

Rules:
- Passage MUST stay strictly within level ${args.level} (vocabulary + grammar).
- Questions are answerable purely from the passage.
- "expected" is the SHORTEST natural answer (a noun phrase, time, name, etc.).
- "acceptable" only if a clear synonym/paraphrase fits.`;
}

function wordRangeFor(level: CefrLevel): string {
  switch (level) {
    case "A1":
      return "30–50";
    case "A2":
      return "50–80";
    case "B1":
      return "80–110";
    case "B2":
      return "100–140";
    case "C1":
    case "C2":
      return "120–180";
  }
}

// ─────────────────────────────────────────────────────────────────────────────

export interface ListeningQuestionResult {
  index: number;
  correct: boolean;
  userAnswer: string;
  expected: string;
  feedback: string;
}

export interface ListeningGrade {
  perQuestion: ListeningQuestionResult[];
  score: number; // 0..1
  summary: string;
}

export function buildListeningGraderPrompt(args: {
  level: CefrLevel;
  passage: string;
  questions: ListeningQuestion[];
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

  return `You are grading a listening-comprehension exercise for a CEFR ${args.level} learner.
Native language: ${native}.

Be lenient about: capitalization, punctuation, articles, slight rewording that preserves meaning, paraphrases.
Be strict about: wrong meaning, wrong fact (different person, time, place).

${BRITISH_ENGLISH_RULE}

Passage the learner heard:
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
