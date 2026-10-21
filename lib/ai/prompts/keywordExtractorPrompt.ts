import type { CefrLevel } from "@/lib/cefr";
import { BRITISH_ENGLISH_RULE } from "./shared";

export interface KeywordSuggestion {
  word: string;
  translation: string;
  definition: string;
  exampleSentence: string;
  /** A short reason why this is worth saving for the learner's level. */
  reason: string;
}

export function buildKeywordExtractorPrompt(args: {
  level: CefrLevel;
  text: string;
  count?: number;
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  const count = args.count ?? 3;
  return `You are helping an English learner at CEFR level ${args.level} (native language: ${native}) build their vocabulary.

Below is a short text the assistant just wrote. Extract the ${count} most useful new words or short phrases that the learner should save to their flashcards. Prefer:
- Words that are clearly above the learner's already-known basics but still relevant for level ${args.level}.
- Useful collocations or phrasal verbs.
- Avoid trivial words (the, a, is) and over-specialized jargon.

${BRITISH_ENGLISH_RULE}

Text:
"""
${args.text}
"""

Return STRICT JSON only (no markdown, no commentary):
{
  "suggestions": [
    {
      "word": "lemma form (e.g. 'commute', not 'commuting')",
      "translation": "${native} translation",
      "definition": "one short English definition appropriate for level ${args.level}",
      "exampleSentence": "a NEW example sentence using the word, suitable for level ${args.level} (don't reuse the original)",
      "reason": "${native} one-line reason this is worth saving"
    }
  ]
}

Return at most ${count} suggestions. If the text contains nothing worth saving for this level, return an empty array.`;
}
