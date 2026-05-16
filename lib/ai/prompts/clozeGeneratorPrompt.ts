import type { CefrLevel } from "@/lib/cefr";
import { syllabusForPrompt, GERMAN_PITFALLS } from "@/lib/cefrSyllabus";

export interface ClozeBlank {
  /** The correct answer (lemma or natural form). */
  answer: string;
  /** Optional list of acceptable alternatives (synonyms / contractions). */
  acceptable?: string[];
  /** Optional 4-option multiple-choice list (one option must equal `answer`). */
  options?: string[];
  /** A short hint shown if the learner asks for help. */
  hint?: string;
}

export interface ClozeSentence {
  /** Sentence with one or more "___" tokens that mark the blank position. */
  text: string;
  blanks: ClozeBlank[];
  /** German translation for context (matches the user's native language). */
  translation: string;
}

export interface ClozeExerciseContent {
  topic: string;
  cefrLevel: CefrLevel;
  sentences: ClozeSentence[];
}

export function buildClozeGeneratorPrompt(args: {
  level: CefrLevel;
  topic?: string;
  count?: number;
  focusWords?: string[];
  /** Specific grammar point to drill (e.g. "a vs an", "3rd person -s"). */
  grammarFocus?: { title: string; explanation: string };
  nativeLanguage?: string;
  multipleChoice?: boolean;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  const count = args.count ?? 5;
  const topic = args.topic ?? "everyday life";
  const focus = args.focusWords?.length
    ? `\nIf possible, weave in some of these focus words across the sentences: ${args.focusWords.join(", ")}.`
    : "";
  const grammar = args.grammarFocus
    ? `\n\nGRAMMAR FOCUS — every blank in this exercise MUST test this specific grammar point:
Title: ${args.grammarFocus.title}
What's tested: ${args.grammarFocus.explanation}

Design each sentence so the blank is precisely where the learner has to apply this rule (and not somewhere else like an article or noun).`
    : "";

  const optionsRule = args.multipleChoice
    ? `\n- For EACH blank, provide 4 plausible "options" (one is the answer). Distractors should be the same word class (e.g. all verbs in correct tense) and same approximate length.\n- The "answer" MUST appear exactly in the "options" array.`
    : "";

  const optionsExample = args.multipleChoice
    ? `, "options": ["go", "goes", "going", "went"]`
    : "";

  return `You are an English exercise designer for a learner at CEFR level ${args.level} whose native language is ${native}.

${syllabusForPrompt(args.level)}

${native === "German" ? GERMAN_PITFALLS + "\n\n" : ""}Generate a cloze (fill-in-the-blank) exercise with exactly ${count} short, natural sentences on the topic: "${topic}".${focus}${grammar}

Strict rules per sentence:
- Difficulty MUST match level ${args.level}. ${levelHint(args.level)}
- Prefer blanks that test grammar structures or vocabulary characteristic of level ${args.level} (see the lists above).
- Replace exactly ONE word per sentence with the token "___" (three underscores).
- The blank must target a meaningful word — typically a verb, noun, preposition or adjective — NOT an article (a/the) and NOT punctuation.
- Provide a short ${native} translation for context.
- "acceptable" should include common synonyms or contractions only if they are naturally interchangeable. Otherwise omit.${optionsRule}

Output STRICT JSON only — no markdown, no commentary:
{
  "topic": "${topic}",
  "cefrLevel": "${args.level}",
  "sentences": [
    {
      "text": "I ___ to school every day.",
      "blanks": [{ "answer": "go", "acceptable": ["walk"]${optionsExample}, "hint": "${native} hint or short English clue" }],
      "translation": "${native} translation here"
    }
  ]
}`;
}

function levelHint(level: CefrLevel): string {
  switch (level) {
    case "A1":
      return "Use only the ~500 most common words. Present simple, simple plurals. 3–7 words per sentence.";
    case "A2":
      return "Use the ~1,000 most common words. Past simple, going-to future, basic modals. 5–12 words per sentence.";
    case "B1":
      return "Up to ~2,000 words. Present perfect, first conditional, common phrasal verbs. 8–18 words per sentence.";
    case "B2":
      return "Up to ~4,000 words. All conditionals, passive voice, gerunds/infinitives. Up to 25 words.";
    case "C1":
      return "Nuanced vocabulary, idioms, advanced linkers. Complex constructions welcome.";
    case "C2":
      return "Native-level texts. Anything goes — focus on naturalness.";
  }
}
