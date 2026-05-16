import type { CefrLevel } from "@/lib/cefr";
import { syllabusForPrompt, GERMAN_PITFALLS } from "@/lib/cefrSyllabus";

/**
 * Word-order exercise: the user assembles a scrambled English sentence
 * by clicking word chips in the right order. Specifically targets the
 * single biggest German-learner pitfall: V2-rule interference (German
 * always puts the verb in second position; English doesn't).
 */
export interface WordOrderItem {
  /** Correct sentence as a single string. */
  correct: string;
  /** German translation for context. */
  german: string;
  /** One-line German hint about the targeted word-order rule. */
  rule: string;
}

export interface WordOrderContent {
  cefrLevel: CefrLevel;
  topic: string;
  items: WordOrderItem[];
}

export function buildWordOrderGenerator(args: {
  level: CefrLevel;
  count?: number;
  topic?: string;
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  const count = Math.max(3, Math.min(8, args.count ?? 5));
  const topicLine = args.topic
    ? `Pick sentences relevant to: "${args.topic}".`
    : `Pick varied everyday topics natural for an adult learner.`;

  return `You are designing a word-order (Satzbau) drill for a CEFR ${args.level} learner whose native language is ${native}.

${syllabusForPrompt(args.level)}

${GERMAN_PITFALLS}

${topicLine}

Generate ${count} English sentences that specifically test word-order rules where German learners often go wrong:
- Subject-Verb-Object order (no V2 rule like in German)
- Adverb placement (frequency adverbs before main verb but after 'be')
- Question word order (auxiliary inversion)
- Indirect questions (subject-verb order, NOT auxiliary inversion)
- Negative inversion (rare, only at C1+)
- Adjective order before nouns (opinion-size-age-shape-colour-origin-material-purpose)

Each sentence must be:
- 5–10 words long (not too short to be trivial, not too long to be confusing as chips)
- Natural English at the ${args.level} level
- Have ONE clearly correct word order — no ambiguity

Output STRICT JSON only:
{
  "cefrLevel": "${args.level}",
  "topic": "${args.topic ?? "everyday life"}",
  "items": [
    {
      "correct": "She always drinks coffee in the morning.",
      "german": "Sie trinkt morgens immer Kaffee.",
      "rule": "${native} hint: Häufigkeitsadverb 'always' steht vor dem Vollverb, nicht am Anfang."
    }
  ]
}`;
}
