import type { CefrLevel } from "@/lib/cefr";
import { syllabusForPrompt, GERMAN_PITFALLS } from "@/lib/cefrSyllabus";
import { BRITISH_ENGLISH_RULE } from "./shared";

/**
 * Word-order exercise: the user assembles a scrambled English sentence
 * by clicking word chips in the right order. Specifically targets the
 * single biggest German-learner pitfall: V2-rule interference (German
 * always puts the verb in second position; English doesn't).
 */
export interface WordOrderItem {
  /** Model answer as a single string — the chips are cut from it and it is shown as the solution. */
  correct: string;
  /**
   * Every correct ordering of exactly these words, `correct` first — adverb
   * placement often allows two ("He doesn't usually…" / "He usually doesn't…").
   * Validated by the generator route. Exercises stored before this field
   * existed lack it; treat a missing list as [correct].
   */
  acceptable?: string[];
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
  const requested =
    args.count !== undefined && Number.isFinite(args.count) ? Math.round(args.count) : 5;
  const count = Math.max(3, Math.min(8, requested));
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
- Negative inversion (rare, only at B2+, e.g. "Never have I seen such a mess.")
- Adjective order before nouns (opinion-size-age-shape-colour-origin-material-purpose)

Each sentence must be:
- 5–10 words long (not too short to be trivial, not too long to be confusing as chips)
- Natural English at the ${args.level} level
- Built so the targeted rule decides the order — avoid sentences whose words can be arranged in many different correct ways

The learner rebuilds each sentence from its shuffled words, and the answer is checked against "acceptable" (capitalisation and punctuation are ignored). So "acceptable" must list EVERY grammatically correct, natural ordering of exactly the same words — same words, same forms, same number of each, nothing added or removed — with "correct" itself as the first entry. Example: "He doesn't usually eat breakfast." and "He usually doesn't eat breakfast." are both correct. Never include an ordering that breaks the rule being tested (e.g. "He doesn't eat usually breakfast."); if you are not sure an ordering is correct, leave it out. Most items have only one or two entries.

"german" is the ${native} translation. "rule" is ONE short ${native} sentence naming the word-order rule.

${BRITISH_ENGLISH_RULE}

Output STRICT JSON only:
{
  "cefrLevel": "${args.level}",
  "topic": "${args.topic ?? "everyday life"}",
  "items": [
    {
      "correct": "She always drinks coffee in the morning.",
      "acceptable": ["She always drinks coffee in the morning.", "In the morning she always drinks coffee."],
      "german": "Sie trinkt morgens immer Kaffee.",
      "rule": "Häufigkeitsadverbien wie 'always' stehen vor dem Vollverb – nicht dahinter wie im Deutschen."
    },
    {
      "correct": "He doesn't usually eat breakfast.",
      "acceptable": ["He doesn't usually eat breakfast.", "He usually doesn't eat breakfast."],
      "german": "Er frühstückt normalerweise nicht.",
      "rule": "'usually' steht vor dem Vollverb; bei Verneinung vor oder nach 'doesn't'."
    }
  ]
}`;
}
