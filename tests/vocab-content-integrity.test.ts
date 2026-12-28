import { describe, it, expect } from "vitest";
import { CURATED_SET_LIST } from "../lib/vocab-sets";

// Content checks for every curated vocab set. Cards are keyed per user
// by `word.toLowerCase()`, so a duplicate headword inside one set silently
// collapses into one card on import (first entry wins).

const ENGLISH_FIELDS = ["word", "definition", "exampleSentence"] as const;

// Common American spellings. British English is the project standard.
// Only the English fields are checked — "Humor", "Labor", "Theater" are
// correct German. Ambiguous forms (license/licence, tire/tyre, check,
// program, practice) are left out on purpose.
const AME_SPELLINGS = [
  "color", "colors", "colored", "coloring", "colorful", "colorless",
  "favor", "favors", "favored", "favorable", "favorite", "favorites",
  "flavor", "flavors", "flavored", "honor", "honors", "honored", "honorable",
  "humor", "labor", "laborer", "neighbor", "neighbors", "neighborhood",
  "behavior", "behaviors", "harbor", "rumor", "rumors", "endeavor",
  "center", "centers", "centered", "theater", "theaters", "fiber", "liter",
  "liters", "kilometer", "kilometers", "centimeter", "centimeters", "meager",
  "defense", "offense", "pretense",
  "traveling", "traveled", "traveler", "travelers", "canceled", "canceling",
  "labeled", "labeling", "modeling", "jewelry", "counselor", "marvelous",
  "fulfill", "fulfillment", "enroll", "enrollment", "skillful", "skillfully",
  "catalog", "gray", "aluminum", "pajamas", "cozy", "mustache", "skeptical",
  "aging", "practiced", "practicing", "toward", "afterward",
];
const AME_RE = new RegExp(`\\b(?:${AME_SPELLINGS.join("|")})\\b`, "gi");
// organize / realization / analyze … (BrE: -ise / -yse). Allow-list for
// words that keep the z in British English as well.
const IZE_RE = /\b[a-z]+?[iy]z(?:e|es|ed|ing|ation|ations|er|ers|able)\b/gi;
const IZE_OK =
  /^(?:(?:re|over|under|out|down|up|super|bite|life|king|queen|pocket|full|half|mid|man|family|mini)-?)?siz(?:e|es|ed|ing)$|^(?:prize[sd]?|seiz(?:e|es|ed|ing)|capsiz(?:e|es|ed|ing)|maize|baize)$/i;

function amSpellings(text: string): string[] {
  const hits = text.match(AME_RE) ?? [];
  const izes = (text.match(IZE_RE) ?? []).filter((t) => !IZE_OK.test(t));
  return [...hits, ...izes];
}

describe("vocab set content", () => {
  it("has no duplicate (lower-cased) headwords within a set", () => {
    const offenders: string[] = [];
    for (const set of CURATED_SET_LIST) {
      const seen = new Set<string>();
      for (const w of set.words) {
        const key = w.word.toLowerCase();
        if (seen.has(key)) offenders.push(`${set.id}: ${key}`);
        seen.add(key);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("has no empty headword, translation, definition or example", () => {
    const offenders: string[] = [];
    for (const set of CURATED_SET_LIST) {
      for (const w of set.words) {
        for (const field of ["word", "translation", "definition", "exampleSentence"] as const) {
          if (!w[field]?.trim()) offenders.push(`${set.id}: ${w.word || "(no word)"} → ${field}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("uses British spelling in headwords, definitions, examples and set texts", () => {
    const offenders: string[] = [];
    for (const set of CURATED_SET_LIST) {
      for (const text of [set.title.en, set.description.en]) {
        for (const hit of amSpellings(text)) offenders.push(`${set.id} (title/description): ${hit}`);
      }
      for (const w of set.words) {
        for (const field of ENGLISH_FIELDS) {
          for (const hit of amSpellings(w[field])) offenders.push(`${set.id}: ${w.word} → ${field}: ${hit}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
