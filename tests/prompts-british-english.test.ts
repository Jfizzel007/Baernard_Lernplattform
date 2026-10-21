import { describe, it, expect } from "vitest";
import { BRITISH_ENGLISH_RULE } from "@/lib/ai/prompts/shared";
import { buildClozeGeneratorPrompt } from "@/lib/ai/prompts/clozeGeneratorPrompt";
import { buildClozeGraderPrompt } from "@/lib/ai/prompts/clozeGraderPrompt";
import { buildSystemPrompt, ROLEPLAY_PRESETS } from "@/lib/ai/prompts/conversationSystemPrompt";
import {
  buildListeningGeneratorPrompt,
  buildListeningGraderPrompt,
} from "@/lib/ai/prompts/listeningPrompts";
import {
  buildReadingGeneratorPrompt,
  buildReadingGraderPrompt,
} from "@/lib/ai/prompts/readingPrompts";
import {
  buildWritingPromptGenerator,
  buildWritingGraderPrompt,
} from "@/lib/ai/prompts/writingPrompts";
import {
  buildTranslationGenerator,
  buildTranslationGrader,
} from "@/lib/ai/prompts/translationPrompts";
import { buildWordOrderGenerator } from "@/lib/ai/prompts/wordOrderPrompt";
import { buildPronunciationGeneratorPrompt } from "@/lib/ai/prompts/pronunciationPrompt";
import { buildVoiceJournalPrompt } from "@/lib/ai/prompts/voiceJournalPrompt";
import { buildMistakePatternsPrompt } from "@/lib/ai/prompts/mistakePatternsPrompt";
import { buildKeywordExtractorPrompt } from "@/lib/ai/prompts/keywordExtractorPrompt";
import { buildVocabExtractionPrompt } from "@/lib/ai/prompts/vocabExtractionPrompt";
import {
  buildLevelTestGeneratorPrompt,
  buildLevelTestGraderPrompt,
} from "@/lib/ai/prompts/levelTestPrompts";

const question = { prompt: "Where did they go?", expected: "on holiday" };

// Every generator, grader and the chat tutor — each must carry the rule.
const PROMPTS: Array<[string, () => string]> = [
  ["cloze generator", () => buildClozeGeneratorPrompt({ level: "B1", topic: "travel" })],
  [
    "cloze grader",
    () =>
      buildClozeGraderPrompt({
        level: "B1",
        sentences: [
          { text: "My favourite ___ is blue.", blanks: [{ answer: "colour" }], translation: "x" },
        ],
        userAnswers: [["color"]],
      }),
  ],
  ["conversation tutor", () => buildSystemPrompt({ level: "B2", topic: "travel" })],
  [
    "conversation roleplay",
    () => buildSystemPrompt({ level: "B1", roleplay: ROLEPLAY_PRESETS[0].prompt }),
  ],
  ["listening generator", () => buildListeningGeneratorPrompt({ level: "B1" })],
  [
    "listening grader",
    () =>
      buildListeningGraderPrompt({
        level: "B1",
        passage: "They went on holiday.",
        questions: [question],
        userAnswers: ["on vacation"],
      }),
  ],
  ["reading generator", () => buildReadingGeneratorPrompt({ level: "B2" })],
  [
    "reading grader",
    () =>
      buildReadingGraderPrompt({
        level: "B2",
        passage: "They went on holiday.",
        questions: [question],
        userAnswers: ["on vacation"],
      }),
  ],
  ["writing task generator", () => buildWritingPromptGenerator({ level: "B1" })],
  [
    "writing grader",
    () =>
      buildWritingGraderPrompt({
        level: "B1",
        promptText: "Describe your flat.",
        userText: "My apartment is my favorite place.",
        minWords: 80,
        maxWords: 130,
      }),
  ],
  ["translation generator", () => buildTranslationGenerator({ level: "B1" })],
  [
    "translation grader",
    () =>
      buildTranslationGrader({
        level: "B1",
        items: [{ german: "Meine Lieblingsfarbe ist Blau.", reference: "My favourite colour is blue.", notes: "x" }],
        userAnswers: ["My favorite color is blue."],
      }),
  ],
  ["word-order generator", () => buildWordOrderGenerator({ level: "B1" })],
  ["pronunciation generator", () => buildPronunciationGeneratorPrompt({ level: "B1" })],
  [
    "voice-journal grader",
    () => buildVoiceJournalPrompt({ level: "B1", transcript: "I organized a trip." }),
  ],
  [
    "mistake-pattern analyser",
    () =>
      buildMistakePatternsPrompt({
        level: "B1",
        corrections: [{ original: "I goed", corrected: "I went", explanation: "irregular" }],
      }),
  ],
  [
    "keyword extractor",
    () => buildKeywordExtractorPrompt({ level: "B1", text: "We queued for the lift." }),
  ],
  [
    "vocab extraction",
    () =>
      buildVocabExtractionPrompt({
        level: "B1",
        word: "queue",
        contextSentence: "We had to queue for an hour.",
      }),
  ],
  ["level-test generator", () => buildLevelTestGeneratorPrompt({ level: "B1" })],
  [
    "level-test grader",
    () =>
      buildLevelTestGraderPrompt({
        level: "B1",
        toGrade: [{ index: 0, item: { kind: "cloze", prompt: "I ___ there." }, userAnswer: "went" }],
        alreadyGraded: [],
      }),
  ],
];

describe("BRITISH_ENGLISH_RULE", () => {
  it("asks for British spelling and vocabulary", () => {
    expect(BRITISH_ENGLISH_RULE).toMatch(/British spelling and vocabulary/);
    expect(BRITISH_ENGLISH_RULE).toMatch(/colour, organise/);
    expect(BRITISH_ENGLISH_RULE).toMatch(/flat, holiday/);
  });

  it("accepts American spelling from the learner instead of marking it wrong", () => {
    expect(BRITISH_ENGLISH_RULE).toMatch(/American spelling and vocabulary in the LEARNER's English are correct/);
    expect(BRITISH_ENGLISH_RULE).toMatch(/color, organize/);
    expect(BRITISH_ENGLISH_RULE).toMatch(/never mark them wrong/);
  });
});

describe("British English in every generator and grader prompt", () => {
  it.each(PROMPTS)("%s includes the rule", (_name, build) => {
    expect(build()).toContain(BRITISH_ENGLISH_RULE);
  });

  it("pronunciation IPA follows the British (non-rhotic) voice", () => {
    const prompt = buildPronunciationGeneratorPrompt({ level: "B1" });
    expect(prompt).toContain("/ˈweðə/");
    expect(prompt).not.toContain('"ipa": "/ˈweðər/"');
    expect(prompt).not.toMatch(/r"-coloring/);
  });

  it("writing grader example uses British vocabulary", () => {
    const prompt = buildWritingGraderPrompt({
      level: "B1",
      promptText: "x",
      userText: "y",
      minWords: 80,
      maxWords: 130,
    });
    expect(prompt).not.toMatch(/to the store/);
  });
});
