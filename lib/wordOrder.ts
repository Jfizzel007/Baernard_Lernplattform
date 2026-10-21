/**
 * Word-order ("Satzbau") checking, shared by the generator route (which
 * validates the model's `acceptable` orderings) and WordOrderPlayer (which
 * grades the learner's chip arrangement).
 *
 * The learner rebuilds the sentence from chips cut out of the reference, and
 * every chip carries its own capitalisation and punctuation ("She",
 * "morning."). A valid alternative order moves those chips around ("in the
 * morning. She always…"), so checks compare the order of the WORDS only:
 * case, whitespace and punctuation never decide.
 */
import type { WordOrderItem } from "@/lib/ai/prompts/wordOrderPrompt";

/** Upper bound on stored orderings per item — a real sentence has a handful at most. */
export const MAX_ACCEPTABLE_ORDERINGS = 8;

/** Typographic apostrophes the model or a keyboard may produce instead of '. */
const APOSTROPHES = /[‘’ʼ`´]/g;
/** Anything that is not a letter or digit at the start or end of a word. */
const EDGE_PUNCTUATION = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

/**
 * The words of a sentence for comparison: lower-cased, apostrophes unified,
 * punctuation stuck to a word's edges removed ("morning." → "morning",
 * "doesn’t" → "doesn't"), empty tokens dropped.
 */
export function wordOrderTokens(sentence: string): string[] {
  return sentence
    .toLowerCase()
    .replace(APOSTROPHES, "'")
    .split(/\s+/)
    .map((word) => word.replace(EDGE_PUNCTUATION, ""))
    .filter((word) => word.length > 0);
}

/** Canonical form of an ordering: its words joined by single spaces. */
export function normalizeWordOrder(sentence: string): string {
  return wordOrderTokens(sentence).join(" ");
}

/** True when both sentences use exactly the same words, the same number of times, in any order. */
export function hasSameWords(a: string, b: string): boolean {
  const wordsA = wordOrderTokens(a).sort();
  const wordsB = wordOrderTokens(b).sort();
  return wordsA.length === wordsB.length && wordsA.every((word, i) => word === wordsB[i]);
}

/**
 * Validates the `acceptable` orderings a model returned for `reference`:
 * keeps strings built from exactly the reference's words, drops duplicates
 * and puts the reference first. Missing or malformed input yields
 * [reference] — the same behaviour as exercises stored before the field.
 */
export function sanitizeAcceptable(reference: string, raw: unknown): string[] {
  const orderings = [reference];
  const seen = new Set([normalizeWordOrder(reference)]);
  if (!Array.isArray(raw)) return orderings;
  for (const candidate of raw) {
    if (orderings.length >= MAX_ACCEPTABLE_ORDERINGS) break;
    if (typeof candidate !== "string") continue;
    const text = candidate.trim().replace(/\s+/g, " ");
    const key = normalizeWordOrder(text);
    if (!key || seen.has(key) || !hasSameWords(text, reference)) continue;
    seen.add(key);
    orderings.push(text);
  }
  return orderings;
}

/**
 * Validates the generator's `items`: keeps entries with a non-empty
 * `correct` sentence, coerces the text fields and sanitises `acceptable`.
 */
export function toWordOrderItems(raw: unknown): WordOrderItem[] {
  if (!Array.isArray(raw)) return [];
  const items: WordOrderItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const { correct, acceptable, german, rule } = entry as Record<string, unknown>;
    if (typeof correct !== "string" || !correct.trim()) continue;
    const reference = correct.trim();
    items.push({
      correct: reference,
      acceptable: sanitizeAcceptable(reference, acceptable),
      german: typeof german === "string" ? german.trim() : "",
      rule: typeof rule === "string" ? rule.trim() : "",
    });
  }
  return items;
}

/**
 * True when the learner's sentence matches the reference or any acceptable
 * ordering, word by word (see wordOrderTokens). Items without `acceptable`
 * (stored before it existed) are checked against the reference alone.
 */
export function isAcceptableWordOrder(
  userSentence: string,
  item: Pick<WordOrderItem, "correct" | "acceptable">
): boolean {
  const answer = normalizeWordOrder(userSentence);
  if (!answer) return false;
  // Stored JSON: don't trust the declared type of `acceptable`.
  const variants: unknown[] = Array.isArray(item.acceptable) ? item.acceptable : [];
  return [item.correct, ...variants].some(
    (ordering) => typeof ordering === "string" && normalizeWordOrder(ordering) === answer
  );
}
