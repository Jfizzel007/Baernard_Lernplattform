import { describe, it, expect } from "vitest";
import { CURATED_SET_LIST, getCuratedSet } from "../lib/vocab-sets";
import type { CuratedSet, CuratedWord } from "../lib/vocab-sets";
import { CAMBRIDGE_ALL_WORDS } from "../lib/vocab-sets/cambridge";

// Content checks for every curated/auto vocab set. Cards are keyed per user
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

// The Cambridge YLE lists include official US variants as their own
// headwords ("gray", "elevator", "pajamas") — those stay verbatim.
const CAMBRIDGE_US_VARIANTS = new Set(
  CAMBRIDGE_ALL_WORDS.filter((w) => w.variant?.us === w.word).map((w) => `${w.tier}:${w.word.toLowerCase()}`)
);
const isOfficialUsVariant = (set: CuratedSet, w: CuratedWord) =>
  set.source?.kind === "cambridge-yle" && CAMBRIDGE_US_VARIANTS.has(`${set.source.tier}:${w.word.toLowerCase()}`);

function mustGet(id: string): CuratedSet {
  const set = getCuratedSet(id);
  if (!set) throw new Error(`missing set ${id}`);
  return set;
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
        if (isOfficialUsVariant(set, w)) continue;
        for (const field of ENGLISH_FIELDS) {
          for (const hit of amSpellings(w[field])) offenders.push(`${set.id}: ${w.word} → ${field}: ${hit}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("keeps the themed B1/B2 sub-packs as exact copies of their master entries", () => {
    const offenders: string[] = [];
    for (const level of ["b1", "b2"] as const) {
      const master = mustGet(`${level}-auto`);
      const byWord = new Map(master.words.map((w) => [w.word.toLowerCase(), w]));
      const covered = new Set<string>();
      const themes = CURATED_SET_LIST.filter((s) => s.id.startsWith(`${level}-theme-`));
      expect(themes.length).toBe(12);
      for (const theme of themes) {
        for (const w of theme.words) {
          const m = byWord.get(w.word.toLowerCase());
          covered.add(w.word.toLowerCase());
          if (!m) offenders.push(`${theme.id}: "${w.word}" not in ${master.id}`);
          else if (JSON.stringify(m) !== JSON.stringify(w)) offenders.push(`${theme.id}: "${w.word}" differs from ${master.id}`);
        }
      }
      for (const w of master.words) {
        if (!covered.has(w.word.toLowerCase())) offenders.push(`${master.id}: "${w.word}" is in no theme pack`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("states the real word count in the auto-generated set descriptions", () => {
    for (const set of CURATED_SET_LIST.filter((s) => /^b[12]-(auto|theme-)/.test(s.id))) {
      expect(set.description.de.startsWith(`${set.words.length} Wörter`), set.id).toBe(true);
      expect(set.description.en.startsWith(`${set.words.length} words`), set.id).toBe(true);
    }
  });

  it("keeps the corrected translations", () => {
    const find = (setId: string, word: string) => mustGet(setId).words.find((w) => w.word === word);
    expect(find("b1-auto", "it")?.translation).toBe("es / ihn / sie");
    expect(find("b1-auto", "IT (information technology)")?.translation).toBe("Informationstechnologie / IT");
    expect(find("b1-theme-tech", "IT (information technology)")).toBeDefined();
    expect(find("b1-auto", "fall")?.translation).toMatch(/^fallen \/ Sturz/);
    expect(find("b1-auto", "flat")?.translation).toBe("Wohnung / flach / eben");
    for (const id of ["b2-auto", "b2-theme-other"]) {
      expect(find(id, "attempt")?.translation).toBe("Versuch / versuchen");
    }
  });

  it("leaves the official Cambridge YLE word counts untouched", () => {
    // The owner wants the official list sizes; spelling fixes only.
    expect(mustGet("cambridge-starters").words).toHaveLength(505);
    expect(mustGet("cambridge-movers").words).toHaveLength(381);
    expect(mustGet("cambridge-flyers").words).toHaveLength(489);
  });
});
