import type { CefrLevel } from "@/lib/cefr";
import { syllabusForPrompt, GERMAN_PITFALLS } from "@/lib/cefrSyllabus";

/**
 * A level test is a mixed-format quiz that proves the learner has mastered a CEFR level.
 *
 * Item shapes:
 *   - "vocab_translate"  : show an English word, learner types the translation in their native language (or vice versa)
 *   - "cloze"            : a sentence with one blank ("___"), learner types the missing word
 *   - "multiple_choice"  : a sentence/question with 3–4 options, learner picks one
 *   - "sentence_order"   : show 4–6 shuffled words, learner reorders into a valid sentence (free-text answer)
 */

export type LevelTestItemKind =
  | "vocab_translate"
  | "cloze"
  | "multiple_choice"
  | "sentence_order";

export interface VocabTranslateItem {
  kind: "vocab_translate";
  prompt: string;          // e.g. "Translate to German: 'apple'"
  source: string;          // the English source word
  expected: string;        // expected target translation (lemma form)
  acceptable?: string[];
  direction: "en_to_native" | "native_to_en";
}

export interface ClozeItem {
  kind: "cloze";
  prompt: string;          // sentence with "___"
  expected: string;
  acceptable?: string[];
  translation: string;
}

export interface MultipleChoiceItem {
  kind: "multiple_choice";
  prompt: string;
  options: string[];
  expectedIndex: number;
  explanation: string;
}

export interface SentenceOrderItem {
  kind: "sentence_order";
  prompt: string;          // "Reorder these words into a sentence:"
  shuffled: string[];
  expected: string;        // the canonical correct sentence
}

export type LevelTestItem =
  | VocabTranslateItem
  | ClozeItem
  | MultipleChoiceItem
  | SentenceOrderItem;

export interface LevelTestContent {
  cefrLevel: CefrLevel;
  passThreshold: number;   // 0..1
  items: LevelTestItem[];
}

export function buildLevelTestGeneratorPrompt(args: {
  level: CefrLevel;
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  return `You are designing an official-looking placement test for CEFR level ${args.level}.
The learner's native language is ${native}.

${syllabusForPrompt(args.level)}

${native === "German" ? GERMAN_PITFALLS + "\n\n" : ""}Generate a balanced mixed-format quiz with EXACTLY 16 items, in this distribution:
- 6 × "vocab_translate" (mix both directions: 3 en→${native}, 3 ${native}→en)
- 6 × "cloze" (single-blank sentences with one "___" each)
- 3 × "multiple_choice" (grammar / usage; 4 options each, expectedIndex 0-based)
- 1 × "sentence_order" (4–6 shuffled words to reorder into a valid sentence)

Coverage requirement:
- Pull vocabulary from AT LEAST 4 different topic areas listed above.
- Each multiple_choice item MUST target a different grammar structure from the list above.
- At least one cloze item MUST test a grammar structure characteristic of level ${args.level} (not just vocabulary).
${native === "German" ? "- At least one item should probe a known German false-friend or grammar pitfall (only if appropriate for the level).\n" : ""}
Strict difficulty rules:
${difficultyHint(args.level)}

Output STRICT JSON only — no markdown fences, no commentary:
{
  "cefrLevel": "${args.level}",
  "passThreshold": 0.8,
  "items": [
    { "kind": "vocab_translate", "prompt": "Translate to ${native}: 'apple'", "source": "apple", "expected": "Apfel", "direction": "en_to_native" },
    { "kind": "vocab_translate", "prompt": "Translate to English: 'Wasser'", "source": "Wasser", "expected": "water", "direction": "native_to_en" },
    { "kind": "cloze", "prompt": "I ___ to school every day.", "expected": "go", "acceptable": ["walk"], "translation": "${native} translation" },
    { "kind": "multiple_choice", "prompt": "What ___ you doing?", "options": ["is", "are", "am", "be"], "expectedIndex": 1, "explanation": "${native} short reason" },
    { "kind": "sentence_order", "prompt": "Reorder into a sentence:", "shuffled": ["coffee", "I", "morning", "the", "drink", "in"], "expected": "I drink coffee in the morning." }
    /* ...16 items total in the exact distribution above */
  ]
}

Important:
- The pass threshold is fixed at 0.8 (80%).
- Items MUST stay strictly within level ${args.level}. Do NOT use vocab/grammar from higher levels.
- For "vocab_translate", "expected" should be the lemma (singular noun, infinitive verb without 'to', no article in ${native}).`;
}

function difficultyHint(level: CefrLevel): string {
  switch (level) {
    case "A1":
      return `- Vocab: only the ~500 most common words (greetings, family, food, numbers, colors, basic verbs).
- Grammar: present simple, "to be", "to have", basic question words, simple plurals, basic articles.
- Sentence length: 3–7 words.
- Avoid: phrasal verbs, past tenses, conditionals, idioms, abstract nouns.`;
    case "A2":
      return `- Vocab: up to ~1,000 most common words (shopping, travel, daily routine, simple opinions).
- Grammar: past simple (regular + common irregular), going-to future, comparatives, basic modals (can/must/should), prepositions of time and place.
- Sentence length: 5–12 words.
- Avoid: complex tenses, passive voice, advanced phrasal verbs.`;
    case "B1":
      return `- Vocab: up to ~2,000 words (work, education, opinions, plans).
- Grammar: present perfect, past continuous, first conditional, common phrasal verbs, basic reported speech.
- Sentence length: 8–18 words; connectors (because, although, however) welcome.
- Avoid: advanced idiomatic expressions, mixed conditionals.`;
    case "B2":
      return `- Vocab: up to ~4,000 words (politics basics, culture, technology, environment).
- Grammar: all conditionals, passive voice, relative clauses, gerunds vs infinitives, advanced modals.
- Sentence length: up to 25 words; complex sentences welcome.`;
    case "C1":
      return `- Vocab: ~8,000 words. Nuance, register-switching, idiomatic phrases, collocations.
- Grammar: subjunctive nuance, inversion, cleft sentences, advanced linking adverbials.`;
    case "C2":
      return `- Vocab: 16,000+ words. Cultural references, literary devices, sarcasm.
- Grammar: native-equivalent — focus on naturalness, rhythm, register.`;
  }
}

// ─────────────────────────────────────────────────────────────────────────────

export interface ItemResult {
  index: number;
  correct: boolean;
  userAnswer: string;
  expected: string;
  feedback: string;
}

export interface LevelTestGrade {
  perItem: ItemResult[];
  score: number;          // 0..1
  passed: boolean;
  summary: string;        // 1–2 sentences in native language
  strengths: string[];    // bullets in native language
  weaknesses: string[];   // bullets in native language
}

export function buildLevelTestGraderPrompt(args: {
  level: CefrLevel;
  passThreshold: number;
  items: LevelTestItem[];
  userAnswers: string[];
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  const itemsForGrader = args.items.map((item, i) => ({
    index: i,
    ...item,
    userAnswer: args.userAnswers[i] ?? "",
  }));

  return `You are an English placement-test grader. Be precise but fair.
Test level: ${args.level}. Pass threshold: ${Math.round(args.passThreshold * 100)}%. Native language: ${native}.

Be lenient about: capitalization, punctuation, obvious typos, accepted alternative forms.
Be strict about: wrong tense, wrong word class, wrong meaning, sentence-order items must match meaning even if word order differs slightly.

Items + user answers (JSON):
${JSON.stringify(itemsForGrader, null, 2)}

Output STRICT JSON only:
{
  "perItem": [
    {
      "index": 0,
      "correct": true,
      "userAnswer": "Apfel",
      "expected": "Apfel",
      "feedback": "${native} one-line feedback"
    }
    /* one entry per item, same order */
  ],
  "score": 0.81,
  "passed": true,
  "summary": "${native} 1–2 sentence overall verdict.",
  "strengths": ["${native} bullet", "${native} bullet"],
  "weaknesses": ["${native} bullet", "${native} bullet"]
}

Rules:
- "perItem" length MUST equal items length.
- "score" = correct count / total.
- "passed" = score ≥ ${args.passThreshold}.
- "summary", "strengths", "weaknesses" all in ${native}.
- 1–3 strengths and 1–3 weaknesses; if perfect, weaknesses can be empty.`;
}
