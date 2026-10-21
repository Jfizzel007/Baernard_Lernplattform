import type { CefrLevel } from "@/lib/cefr";
import { syllabusForPrompt, GERMAN_PITFALLS } from "@/lib/cefrSyllabus";
import { BRITISH_ENGLISH_RULE } from "./shared";

/**
 * Translation drill: the learner gets one or more German sentences and has
 * to produce the English equivalent. Active output is the strongest learning
 * signal we can ask for — much harder than recognising a correct option but
 * directly transferable to real-world usage.
 *
 * Each sentence has:
 *   - german: source sentence the learner must translate
 *   - reference: one canonical English translation (we accept variations)
 *   - notes: one-line German hint about the targeted grammar/vocab
 */
export interface TranslationItem {
  german: string;
  reference: string;
  notes: string;
}

export interface TranslationContent {
  cefrLevel: CefrLevel;
  topic: string;
  items: TranslationItem[];
}

export function buildTranslationGenerator(args: {
  level: CefrLevel;
  topic?: string;
  count?: number;
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  const count = Math.max(3, Math.min(8, args.count ?? 5));
  const topicLine = args.topic
    ? `Pick sentences relevant to: "${args.topic}".`
    : `Pick everyday topics natural for an adult ${args.level} learner.`;

  return `You are creating a German→English translation drill for a CEFR ${args.level} learner.

${syllabusForPrompt(args.level)}

${GERMAN_PITFALLS}

${topicLine}

Generate ${count} German sentences. Each one must:
- Be natural German (not stilted "translation-ese")
- Be translatable into clean English at exactly the ${args.level} grammar/vocab level
- Target ONE specific tricky thing for German learners (false friends, tense interference, word order, prepositions, articles)

Output STRICT JSON only:
{
  "cefrLevel": "${args.level}",
  "topic": "${args.topic ?? "everyday life"}",
  "items": [
    {
      "german": "Eine natürliche deutsche Beispielzeile.",
      "reference": "A natural English translation.",
      "notes": "${native} hint about what to watch out for (e.g. 'becomes' ≠ 'bekommen')."
    }
  ]
}

CRITICAL:
- The "reference" translation MUST be grammatically perfect and idiomatic British English
- Difficulty MUST match ${args.level} — easier sentences for A1, longer/more clauses for B2+
- "notes" is in ${native}, exactly one short hint per item

${BRITISH_ENGLISH_RULE}`;
}

/**
 * Per-item grading result. The grader compares the learner's English to the
 * reference but is lenient about valid synonyms and equivalent constructions.
 */
export interface TranslationGradeItem {
  /** What the learner produced (echoed for the result UI). */
  userAnswer: string;
  /** Final correctness verdict. */
  correct: boolean;
  /** 0..1 score — partial credit for "almost right" (e.g. one wrong preposition). */
  score: number;
  /** Encouraging native-language explanation: what was right, what to fix, ONE sentence. */
  feedback: string;
  /** Optional cleaned-up version if the user's answer is close but rough. */
  improved?: string;
}

export interface TranslationGradeResult {
  perItem: TranslationGradeItem[];
  /** Overall 0..1 score for the whole drill. */
  overallScore: number;
  /** 1–2 sentence summary in native language. */
  summary: string;
}

export function buildTranslationGrader(args: {
  level: CefrLevel;
  items: TranslationItem[];
  userAnswers: string[];
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  const pairs = args.items.map((it, i) => ({
    german: it.german,
    reference: it.reference,
    notes: it.notes,
    user: args.userAnswers[i] ?? "",
  }));

  return `You are grading translations a CEFR ${args.level} learner produced from German into English.
Their native language is ${native}.

For each item:
- Compare the learner's answer to the reference
- Be LENIENT about valid synonyms, contractions, BrE/AmE differences, optional commas
- Be STRICT about wrong tense, wrong preposition, false friends, broken word order
- Give partial credit (0.5–0.8) for "almost right" — only wholly wrong = 0
- The "improved" field should be the user's answer with minimal fixes — DO NOT rewrite into a different sentence; only fix actual errors
- "feedback" is ONE short ${native} sentence — what was right + what to fix. Encouraging, never patronising.

${BRITISH_ENGLISH_RULE}

Items to grade:
${JSON.stringify(pairs, null, 2)}

Output STRICT JSON only:
{
  "perItem": [
    {
      "userAnswer": "exact echo of what the learner typed",
      "correct": true,
      "score": 1.0,
      "feedback": "${native} encouraging one-liner",
      "improved": "optional: cleaned version if close-but-rough; OMIT if perfect"
    }
  ],
  "overallScore": 0.85,
  "summary": "${native} 1–2 sentence summary of strengths and the single most important thing to work on next."
}`;
}

export const TRANSLATION_DEFAULT_COUNT = 5;
