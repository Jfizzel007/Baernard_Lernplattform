import type { CefrLevel } from "@/lib/cefr";
import { BRITISH_ENGLISH_RULE } from "./shared";

export interface PronunciationItem {
  text: string;          // sentence to read aloud
  ipa?: string;          // optional IPA for the trickiest word
  translation: string;   // native-language translation
  focusHint?: string;    // 1 short sentence about what's tricky
}

export interface PronunciationContent {
  cefrLevel: CefrLevel;
  items: PronunciationItem[];
}

export function buildPronunciationGeneratorPrompt(args: {
  level: CefrLevel;
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  return `You are designing a pronunciation drill for a CEFR ${args.level} learner whose native language is ${native}.

Generate 5 short sentences for the learner to read aloud. Mix easy + tricky pronunciation challenges typical for ${native} speakers (e.g. "th" sounds, "w" vs "v", the British "r" — never rolled, silent in words like "car", "first", "water" — vowel length, weak vs strong syllables).

The model audio is a British (RP) voice, so target British pronunciation throughout.

Strict per item:
- Length 4–10 words per sentence at level ${args.level}.
- Include the ${native} translation.
- "focusHint" is a one-line ${native} note about what's tricky for ${native} speakers (skip if nothing tricky).
- "ipa" is OPTIONAL for the trickiest single word in the sentence, in British RP transcription (non-rhotic: /ˈweðə/, not /ˈweðər/).

${BRITISH_ENGLISH_RULE}

Output STRICT JSON only:
{
  "cefrLevel": "${args.level}",
  "items": [
    {
      "text": "I think this weather is wonderful.",
      "ipa": "/ˈweðə/",
      "translation": "${native} translation",
      "focusHint": "${native} hint"
    }
  ]
}`;
}

// ─────────────────────────────────────────────────────────────────────────────

/** Compare two strings character-by-character ignoring case + punctuation. */
export function similarityScore(a: string, b: string): number {
  const norm = (s: string) =>
    s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").trim().replace(/\s+/g, " ");
  const A = norm(a);
  const B = norm(b);
  if (A === B) return 1;
  if (A.length === 0 || B.length === 0) return 0;

  // Levenshtein distance for short strings.
  const m = A.length;
  const n = B.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...new Array(n).fill(0)]) as number[][];
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = A[i - 1] === B[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  const distance = dp[m][n];
  return 1 - distance / Math.max(m, n);
}

/** Word-level diff: returns per-word "ok" / "miss" / "extra" markers. */
export interface WordDiff {
  expected: string[];          // word tokens of the target
  matched: ("ok" | "miss")[];  // for each expected word
  extras: string[];            // user-spoken words not in expected
}

export function diffSpoken(expected: string, spoken: string): WordDiff {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s']/gu, "")
      .split(/\s+/)
      .filter(Boolean);
  const exp = norm(expected);
  const usr = norm(spoken);

  // Greedy match: walk expected, find each word in usr in-order.
  const used = new Array(usr.length).fill(false);
  const matched: ("ok" | "miss")[] = [];
  let cursor = 0;
  for (const w of exp) {
    let found = -1;
    for (let i = cursor; i < usr.length; i++) {
      if (!used[i] && usr[i] === w) {
        found = i;
        break;
      }
    }
    if (found >= 0) {
      used[found] = true;
      matched.push("ok");
      cursor = found + 1;
    } else {
      matched.push("miss");
    }
  }
  const extras: string[] = [];
  for (let i = 0; i < usr.length; i++) if (!used[i]) extras.push(usr[i]);

  return { expected: exp, matched, extras };
}
