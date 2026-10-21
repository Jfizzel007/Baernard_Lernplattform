import type { CefrLevel } from "@/lib/cefr";
import { syllabusForPrompt, GERMAN_PITFALLS } from "@/lib/cefrSyllabus";
import { BRITISH_ENGLISH_RULE } from "./shared";

export interface WritingPromptContent {
  cefrLevel: CefrLevel;
  prompt: string;        // English task description
  promptTranslation: string;  // native-language translation
  minWords: number;
  maxWords: number;
  tipsInNative: string[];     // 2–3 short bullets in native language
}

export function buildWritingPromptGenerator(args: {
  level: CefrLevel;
  topic?: string;
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  const range = wordRange(args.level);
  const topicLine = args.topic
    ? `The topic must be: "${args.topic}".`
    : `Pick a relevant, age-appropriate topic for an adult learner (work, travel, daily life, opinions).`;

  return `You are designing a writing task for a CEFR ${args.level} learner whose native language is ${native}.

${syllabusForPrompt(args.level)}

${topicLine}

${BRITISH_ENGLISH_RULE}

Output STRICT JSON only:
{
  "cefrLevel": "${args.level}",
  "prompt": "Short, clear English writing task (1–2 sentences). Tell the learner what to write about and which form (e.g. email, paragraph, story).",
  "promptTranslation": "${native} translation of the prompt",
  "minWords": ${range[0]},
  "maxWords": ${range[1]},
  "tipsInNative": [
    "${native} short tip 1",
    "${native} short tip 2",
    "${native} short tip 3"
  ]
}

Tips should be ${native} hints relevant to the level (e.g. "Use past simple for events", "Start with a greeting").`;
}

function wordRange(level: CefrLevel): [number, number] {
  switch (level) {
    case "A1":
      return [25, 50];
    case "A2":
      return [50, 80];
    case "B1":
      return [80, 130];
    case "B2":
      return [120, 180];
    case "C1":
      return [180, 250];
    case "C2":
      return [220, 300];
  }
}

// ─────────────────────────────────────────────────────────────────────────────

export interface WritingFeedbackIssue {
  excerpt: string;       // exact substring of the user's text
  category: "grammar" | "vocabulary" | "spelling" | "style" | "clarity";
  suggestion: string;    // corrected phrasing
  explanation: string;   // 1 short sentence in native language
}

export interface WritingFeedback {
  /** 0..1 holistic score considering accuracy + range + task achievement. */
  overallScore: number;
  scores: {
    grammar: number;       // 0..1
    vocabulary: number;    // 0..1
    organization: number;  // 0..1
    taskCompletion: number;// 0..1
  };
  summary: string;          // 2–3 sentences in native language
  improvedVersion: string;  // a polished rewrite of the user's text at the same level
  issues: WritingFeedbackIssue[];
}

export function buildWritingGraderPrompt(args: {
  level: CefrLevel;
  promptText: string;
  userText: string;
  minWords: number;
  maxWords: number;
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  return `You are an experienced English writing teacher grading a CEFR ${args.level} learner's response.
Native language: ${native}.

${native === "German" ? GERMAN_PITFALLS + "\n\n" : ""}${BRITISH_ENGLISH_RULE}

Task the learner saw:
"""
${args.promptText}
"""
Word range expected: ${args.minWords}–${args.maxWords}.

Learner's text:
"""
${args.userText}
"""

Provide:
1. An honest holistic score (0..1) and per-dimension scores (grammar / vocabulary / organization / taskCompletion).
2. A 2–3 sentence summary in ${native}: what worked, what to improve.
3. An improved version: keep the learner's voice and ideas, fix the issues, stay within level ${args.level}.
4. A list of 3–8 specific issues, each with the exact excerpt, category, suggestion and short ${native} explanation.

Output STRICT JSON only:
{
  "overallScore": 0.74,
  "scores": { "grammar": 0.7, "vocabulary": 0.8, "organization": 0.75, "taskCompletion": 0.8 },
  "summary": "${native} 2–3 sentences",
  "improvedVersion": "Polished English rewrite at level ${args.level}",
  "issues": [
    {
      "excerpt": "I goed to the shop",
      "category": "grammar",
      "suggestion": "I went to the shop",
      "explanation": "${native} short reason"
    }
  ]
}`;
}
