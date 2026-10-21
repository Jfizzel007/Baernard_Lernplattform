import type { CefrLevel } from "@/lib/cefr";
import { BRITISH_ENGLISH_RULE } from "./shared";

export interface MistakePattern {
  category: string;        // short tag in native language (e.g. "Tempora", "Artikel", "Wortwahl")
  count: number;
  description: string;     // 1 sentence in native language
  examples: string[];      // up to 3 short example excerpts from the user's mistakes
  fix: string;             // 1 sentence advice in native language
}

export interface MistakePatternsReport {
  totalMistakes: number;
  patterns: MistakePattern[];
  /** Encouraging 1–2 sentence summary in native language. */
  summary: string;
}

export function buildMistakePatternsPrompt(args: {
  level: CefrLevel;
  corrections: Array<{ original: string; corrected: string; explanation: string }>;
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  // Cap input to avoid prompt bloat. Most useful insights come from the latest sample.
  const sample = args.corrections.slice(-150);

  return `You are an English-teaching assistant analysing recurring mistakes by a CEFR ${args.level} learner whose native language is ${native}.

Below is a list of corrections the learner has received over time, in chronological order:
${JSON.stringify(sample, null, 2)}

Group these into 3–6 categories like:
- "Tempora" (verb tenses: present perfect vs simple past)
- "Artikel" (article use)
- "Wortwahl" (word choice / false friends)
- "Wortstellung" (word order)
- "Präpositionen" (prepositions)
- "Singular/Plural"
- "Rechtschreibung"
- "False friends DE→EN"
…or whatever categories actually fit the data.

${BRITISH_ENGLISH_RULE}
So a correction that only changes American to British spelling or vocabulary is not a mistake — leave it out of every category.

For each category, return:
- "category": short label IN ${native}
- "count": how many corrections in this category
- "description": one ${native} sentence describing the pattern
- "examples": up to 3 short excerpts (use the "original → corrected" form, e.g. "I goed → I went")
- "fix": one ${native} sentence with a concrete tip to avoid the mistake

Output STRICT JSON only:
{
  "totalMistakes": ${sample.length},
  "patterns": [
    {
      "category": "Tempora",
      "count": 7,
      "description": "${native}",
      "examples": ["I goed → I went"],
      "fix": "${native} fix tip"
    }
  ],
  "summary": "${native} encouraging 1–2 sentence summary."
}

Sort patterns by descending count. If the sample is too small (< 5 mistakes), return one pattern called "Zu wenige Daten" with a kind ${native} note.`;
}
