import type { CefrLevel } from "@/lib/cefr";
import { BRITISH_ENGLISH_RULE } from "./shared";

export interface VocabExtraction {
  word: string;
  translation: string;
  definition: string;
  exampleSentence: string;
}

export function buildVocabExtractionPrompt(args: {
  word: string;
  contextSentence: string;
  level: CefrLevel;
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  return `You are a precise dictionary assistant for an English learner at CEFR level ${args.level} whose native language is ${native}.

The learner has selected the word or short phrase: "${args.word}"
It appeared in this sentence: "${args.contextSentence}"

Return a single, strict JSON object (no markdown, no commentary) with these keys:
{
  "word": "the lemma/base form of the selected term",
  "translation": "the most common ${native} translation in this context",
  "definition": "a one-sentence English definition appropriate for level ${args.level}",
  "exampleSentence": "a fresh example sentence using the word, suitable for level ${args.level} (NOT the original sentence)"
}

Rules:
- Output VALID JSON only. No prose before or after.
- "translation" should be just the word(s), not a full sentence.
- The example sentence should be ${args.level === "A1" || args.level === "A2" ? "very short and simple" : "natural and contextual"}.

${BRITISH_ENGLISH_RULE}`;
}
