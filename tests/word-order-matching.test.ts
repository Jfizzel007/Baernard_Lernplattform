import { describe, it, expect } from "vitest";
import {
  hasSameWords,
  isAcceptableWordOrder,
  normalizeWordOrder,
  sanitizeAcceptable,
  toWordOrderItems,
  MAX_ACCEPTABLE_ORDERINGS,
} from "@/lib/wordOrder";
import { buildWordOrderGenerator } from "@/lib/ai/prompts/wordOrderPrompt";

const ADVERB_ITEM = {
  correct: "He doesn't usually eat breakfast.",
  acceptable: ["He doesn't usually eat breakfast.", "He usually doesn't eat breakfast."],
};

describe("normalizeWordOrder", () => {
  it("ignores case, surrounding whitespace, repeated spaces and trailing punctuation", () => {
    expect(normalizeWordOrder("  He   doesn't usually eat breakfast. ")).toBe(
      "he doesn't usually eat breakfast"
    );
    expect(normalizeWordOrder("Where is the station?")).toBe("where is the station");
  });

  it("ignores punctuation riding on a chip that moved mid-sentence", () => {
    // Chips come from "She always drinks coffee in the morning." — "morning." keeps its dot.
    expect(normalizeWordOrder("in the morning. She always drinks coffee")).toBe(
      "in the morning she always drinks coffee"
    );
  });

  it("unifies typographic apostrophes but keeps contractions intact", () => {
    expect(normalizeWordOrder("He doesn’t care.")).toBe("he doesn't care");
  });
});

describe("isAcceptableWordOrder", () => {
  it("accepts the main reference", () => {
    expect(isAcceptableWordOrder("He doesn't usually eat breakfast.", ADVERB_ITEM)).toBe(true);
  });

  it("accepts any listed variant", () => {
    expect(isAcceptableWordOrder("He usually doesn't eat breakfast.", ADVERB_ITEM)).toBe(true);
    expect(isAcceptableWordOrder("he usually doesn't eat breakfast", ADVERB_ITEM)).toBe(true);
  });

  it("rejects orders that are not listed", () => {
    expect(isAcceptableWordOrder("He doesn't eat usually breakfast.", ADVERB_ITEM)).toBe(false);
    expect(isAcceptableWordOrder("Usually he breakfast doesn't eat.", ADVERB_ITEM)).toBe(false);
  });

  it("rejects an empty answer", () => {
    expect(isAcceptableWordOrder("   ", ADVERB_ITEM)).toBe(false);
  });

  it("checks items stored without `acceptable` against the reference alone", () => {
    const legacy = { correct: "She always drinks coffee in the morning." };
    expect(isAcceptableWordOrder("she always drinks coffee in the morning", legacy)).toBe(true);
    expect(isAcceptableWordOrder("She drinks always coffee in the morning.", legacy)).toBe(false);
  });

  it("accepts a valid fronted adverbial although the dot sits on a moved chip", () => {
    const item = {
      correct: "She always drinks coffee in the morning.",
      acceptable: [
        "She always drinks coffee in the morning.",
        "In the morning she always drinks coffee.",
      ],
    };
    expect(isAcceptableWordOrder("in the morning. She always drinks coffee", item)).toBe(true);
  });
});

describe("sanitizeAcceptable", () => {
  it("falls back to [reference] when the list is missing or malformed", () => {
    expect(sanitizeAcceptable("I am here.", undefined)).toEqual(["I am here."]);
    expect(sanitizeAcceptable("I am here.", "I am here.")).toEqual(["I am here."]);
    expect(sanitizeAcceptable("I am here.", [])).toEqual(["I am here."]);
  });

  it("keeps the reference first, drops duplicates, other words and non-strings", () => {
    expect(
      sanitizeAcceptable(ADVERB_ITEM.correct, [
        "He usually doesn't eat breakfast.",
        "he doesn't usually eat breakfast", // same as the reference
        "He does not usually eat breakfast.", // different words
        "He usually doesn't eat any breakfast.", // extra word
        42,
        "  He usually   doesn't eat breakfast.  ", // duplicate variant
      ])
    ).toEqual(["He doesn't usually eat breakfast.", "He usually doesn't eat breakfast."]);
  });

  it("caps the number of stored orderings", () => {
    const permute = (words: string[]): string[][] =>
      words.length <= 1
        ? [words]
        : words.flatMap((w, i) =>
            permute([...words.slice(0, i), ...words.slice(i + 1)]).map((rest) => [w, ...rest])
          );
    const all = permute(["one", "two", "three", "four"]).map((p) => p.join(" "));
    expect(all).toHaveLength(24);
    expect(sanitizeAcceptable("one two three four", all)).toHaveLength(MAX_ACCEPTABLE_ORDERINGS);
  });
});

describe("hasSameWords", () => {
  it("compares word multisets, ignoring case and punctuation", () => {
    expect(hasSameWords("He usually doesn't eat breakfast.", "he doesn't usually eat breakfast")).toBe(true);
    expect(hasSameWords("the the cat", "the cat cat")).toBe(false);
  });
});

describe("toWordOrderItems", () => {
  it("validates generator items and always provides `acceptable`", () => {
    const items = toWordOrderItems([
      { correct: " He doesn't usually eat breakfast. ", german: "Er frühstückt normalerweise nicht.", rule: "r" },
      { correct: "", german: "leer" },
      "junk",
      { correct: "Do you like tea?", acceptable: ["Do you like tea?", "You do like tea?"], german: 1 },
    ]);
    expect(items).toEqual([
      {
        correct: "He doesn't usually eat breakfast.",
        acceptable: ["He doesn't usually eat breakfast."],
        german: "Er frühstückt normalerweise nicht.",
        rule: "r",
      },
      // "You do like tea?" uses the same words, so it passes validation —
      // grammar is the prompt's job; the route only guarantees the words.
      {
        correct: "Do you like tea?",
        acceptable: ["Do you like tea?", "You do like tea?"],
        german: "",
        rule: "",
      },
    ]);
  });

  it("returns nothing for a non-array", () => {
    expect(toWordOrderItems({ correct: "x" })).toEqual([]);
  });
});

describe("word-order generator prompt", () => {
  it("asks for every acceptable ordering instead of a single correct one", () => {
    const prompt = buildWordOrderGenerator({ level: "B1" });
    expect(prompt).toMatch(/"acceptable" must list EVERY grammatically correct, natural ordering/);
    expect(prompt).toContain('"He usually doesn\'t eat breakfast."');
    expect(prompt).not.toMatch(/ONE clearly correct word order/);
  });

  it("clamps an invalid count", () => {
    expect(buildWordOrderGenerator({ level: "B1", count: Number.NaN })).toMatch(/Generate 5 English sentences/);
    expect(buildWordOrderGenerator({ level: "B1", count: 50 })).toMatch(/Generate 8 English sentences/);
  });
});
