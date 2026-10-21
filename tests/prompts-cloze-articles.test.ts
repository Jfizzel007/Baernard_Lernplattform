import { describe, it, expect } from "vitest";
import {
  buildClozeGeneratorPrompt,
  isArticleFocus,
} from "@/lib/ai/prompts/clozeGeneratorPrompt";
import { getTopic, findTopicByTitle } from "@/lib/grammar/topics";

/** The grammarFocus the lessons page sends for a grammar drill (app/lessons/page.tsx). */
function drillFocus(id: string): { title: string; explanation: string } {
  const topic = getTopic(id);
  if (!topic) throw new Error(`grammar topic "${id}" not found`);
  return { title: topic.title.en, explanation: topic.explanation.en };
}

const FORBIDS_ARTICLE_BLANKS = /NOT an article/;

describe("cloze generator — article blanks", () => {
  it("the 'a or an?' drill blanks the articles instead of forbidding them", () => {
    const prompt = buildClozeGeneratorPrompt({ level: "A1", grammarFocus: drillFocus("a-vs-an") });
    expect(prompt).not.toMatch(FORBIDS_ARTICLE_BLANKS);
    expect(prompt).not.toMatch(/not somewhere else like an article/);
    expect(prompt).toMatch(/The blank MUST be the article \(a, an or the\)/);
    expect(prompt).toMatch(/every blank in this exercise MUST test this specific grammar point/);
  });

  it("the article drill's example blanks an article, also in multiple-choice mode", () => {
    const prompt = buildClozeGeneratorPrompt({
      level: "A1",
      grammarFocus: drillFocus("a-vs-an"),
      multipleChoice: true,
    });
    expect(prompt).toContain('"text": "I waited ___ hour for the bus."');
    expect(prompt).toContain('"options": ["a", "an", "the", "some"]');
    expect(prompt).not.toContain('"text": "I ___ to school every day."');
  });

  it("other grammar drills still keep articles out of the blanks", () => {
    const prompt = buildClozeGeneratorPrompt({
      level: "A1",
      grammarFocus: drillFocus("third-person-s"),
    });
    expect(prompt).toMatch(FORBIDS_ARTICLE_BLANKS);
    expect(prompt).toMatch(/not somewhere else like an article or noun/);
  });

  it("plain cloze exercises still keep articles out of the blanks", () => {
    expect(buildClozeGeneratorPrompt({ level: "B1" })).toMatch(FORBIDS_ARTICLE_BLANKS);
  });
});

describe("isArticleFocus", () => {
  it("uses the curated topic's category when the title is known", () => {
    expect(isArticleFocus(drillFocus("a-vs-an"))).toBe(true);
    expect(isArticleFocus(drillFocus("in-on-at-place"))).toBe(false);
    expect(isArticleFocus(drillFocus("past-simple"))).toBe(false);
  });

  it("recognises free-form article focuses by wording", () => {
    expect(isArticleFocus({ title: "Articles", explanation: "the vs no article" })).toBe(true);
    expect(isArticleFocus({ title: "a vs. an", explanation: "Sound decides." })).toBe(true);
    expect(isArticleFocus({ title: "Modal verbs", explanation: "can, must, should" })).toBe(false);
  });

  it("finds curated topics by English or German title", () => {
    expect(findTopicByTitle("a or an?")?.id).toBe("a-vs-an");
    expect(findTopicByTitle("a oder an?")?.id).toBe("a-vs-an");
    expect(findTopicByTitle("Unknown topic")).toBeNull();
  });
});
