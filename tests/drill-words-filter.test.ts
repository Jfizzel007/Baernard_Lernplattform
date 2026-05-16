import { describe, it, expect } from "vitest";

/**
 * Regression test for the level-test → cloze drill bug.
 *
 * The bug: clicking "Schwächen üben" after a failed level test passed
 * German lemmas (from `vocab_translate` items where direction is
 * `en_to_native` — the `expected` field stores the German answer) as
 * `focusWords` into the cloze generator. The generator can't reliably
 * weave German lemmas into English sentences, so the produced exercise
 * was malformed and `Korrigieren` would error out at the grade endpoint.
 *
 * Fix: filter `expected` to only English lemmas
 *   - `cloze` items: always English ✓
 *   - `vocab_translate` items: only `direction === "native_to_en"` ✓
 *   - everything else: skip
 *   - belt-and-braces: regex-check that the string is purely Latin letters
 */

type Item =
  | { kind: "vocab_translate"; expected: string; direction: "en_to_native" | "native_to_en" }
  | { kind: "cloze"; expected: string }
  | { kind: "multiple_choice"; expected: string }
  | { kind: "sentence_order"; expected: string };

interface PerItem {
  index: number;
  correct: boolean;
}

// This mirrors the filter logic in app/lessons/LevelTestPlayer.tsx (the
// 'drillWords' computation in the result stage).
function buildDrillWords(perItem: PerItem[], items: Item[]): string[] {
  const ENGLISH_WORD_RE = /^[a-z][a-z'\s-]*$/i;
  return perItem
    .filter((r) => !r.correct)
    .map((r) => ({ result: r, item: items[r.index] }))
    .filter(({ item }) => {
      if (!item) return false;
      if (item.kind === "cloze") return true;
      if (item.kind === "vocab_translate") return item.direction === "native_to_en";
      return false;
    })
    .map(({ item }) => item.expected.trim().toLowerCase())
    .filter((w) => w.length > 0 && w.split(/\s+/).length <= 3)
    .filter((w) => ENGLISH_WORD_RE.test(w))
    .filter((w, i, arr) => arr.indexOf(w) === i)
    .slice(0, 8);
}

describe("Level-test → cloze drill: focusWords must be English-only", () => {
  it("accepts English from cloze items", () => {
    const items: Item[] = [{ kind: "cloze", expected: "went" }];
    const perItem: PerItem[] = [{ index: 0, correct: false }];
    expect(buildDrillWords(perItem, items)).toEqual(["went"]);
  });

  it("accepts English from native_to_en vocab items (German prompt → English answer)", () => {
    const items: Item[] = [
      { kind: "vocab_translate", expected: "apple", direction: "native_to_en" },
    ];
    const perItem: PerItem[] = [{ index: 0, correct: false }];
    expect(buildDrillWords(perItem, items)).toEqual(["apple"]);
  });

  it("REJECTS German from en_to_native vocab items (English prompt → German answer)", () => {
    const items: Item[] = [
      { kind: "vocab_translate", expected: "Apfel", direction: "en_to_native" },
    ];
    const perItem: PerItem[] = [{ index: 0, correct: false }];
    expect(buildDrillWords(perItem, items)).toEqual([]);
  });

  it("REJECTS German with umlauts even if direction was mislabelled", () => {
    const items: Item[] = [
      { kind: "vocab_translate", expected: "schön", direction: "native_to_en" }, // mislabelled
    ];
    const perItem: PerItem[] = [{ index: 0, correct: false }];
    expect(buildDrillWords(perItem, items)).toEqual([]);
  });

  it("skips multiple_choice and sentence_order items", () => {
    const items: Item[] = [
      { kind: "multiple_choice", expected: "B" },
      { kind: "sentence_order", expected: "I went home." },
    ];
    const perItem: PerItem[] = [
      { index: 0, correct: false },
      { index: 1, correct: false },
    ];
    expect(buildDrillWords(perItem, items)).toEqual([]);
  });

  it("dedupes and caps at 8", () => {
    const items: Item[] = Array.from({ length: 12 }, (_, i) => ({
      kind: "cloze" as const,
      expected: `word${i}`,
    }));
    items.push({ kind: "cloze", expected: "word0" }); // dup
    const perItem: PerItem[] = items.map((_, i) => ({ index: i, correct: false }));
    const out = buildDrillWords(perItem, items);
    expect(out.length).toBeLessThanOrEqual(8);
    expect(new Set(out).size).toBe(out.length); // unique
  });

  it("realistic mixed scenario: only the truly English ones survive", () => {
    const items: Item[] = [
      { kind: "vocab_translate", expected: "Apfel", direction: "en_to_native" }, // German — REJECT
      { kind: "vocab_translate", expected: "house", direction: "native_to_en" }, // English — KEEP
      { kind: "cloze", expected: "went" }, // English — KEEP
      { kind: "multiple_choice", expected: "A" }, // skip
      { kind: "vocab_translate", expected: "Schule", direction: "en_to_native" }, // German — REJECT
    ];
    const perItem: PerItem[] = items.map((_, i) => ({ index: i, correct: false }));
    expect(buildDrillWords(perItem, items)).toEqual(["house", "went"]);
  });
});
