import { describe, it, expect } from "vitest";
import { CEFR_SYLLABUS, GERMAN_PITFALLS, syllabusForPrompt } from "@/lib/cefrSyllabus";
import { buildWordOrderGenerator } from "@/lib/ai/prompts/wordOrderPrompt";

describe("CEFR syllabus — Cambridge YLE tiers", () => {
  // Starters = Pre-A1, Movers = A1, Flyers = A2.
  it("cites Starters and Movers (not Flyers) for A1", () => {
    const a1 = syllabusForPrompt("A1");
    expect(a1).not.toMatch(/Flyers/);
    expect(a1).toMatch(/Starters/);
    expect(a1).toMatch(/Movers/);
  });

  it("cites Flyers for A2", () => {
    expect(`${CEFR_SYLLABUS.A2.vocabSize} ${CEFR_SYLLABUS.A2.source}`).toMatch(/Flyers/);
  });
});

describe("prompt consistency fixes", () => {
  it("German pitfalls separate V2 inversion from verb-final subordinate clauses", () => {
    expect(GERMAN_PITFALLS).not.toMatch(/subordinate clauses \(no V2/);
    expect(GERMAN_PITFALLS).toMatch(/no V2 inversion after a fronted adverbial/);
    expect(GERMAN_PITFALLS).toMatch(/no verb-final subordinate clauses/);
  });

  it("word-order drill allows negative inversion from B2, matching the B2 syllabus", () => {
    expect(CEFR_SYLLABUS.B2.grammar.join(" ")).toMatch(/inversion/);
    expect(buildWordOrderGenerator({ level: "B2" })).toMatch(/Negative inversion \(rare, only at B2\+/);
  });
});
