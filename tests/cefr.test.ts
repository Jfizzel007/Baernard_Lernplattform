import { describe, it, expect } from "vitest";
import { CEFR_LEVELS, isCefrLevel } from "@/lib/cefr";
import { buildSystemPrompt } from "@/lib/ai/prompts/conversationSystemPrompt";

describe("cefr helpers", () => {
  it("recognizes valid CEFR levels", () => {
    for (const lvl of CEFR_LEVELS) {
      expect(isCefrLevel(lvl)).toBe(true);
    }
    expect(isCefrLevel("D1")).toBe(false);
    expect(isCefrLevel(undefined)).toBe(false);
  });

  it("includes the requested level in the system prompt", () => {
    const prompt = buildSystemPrompt({ level: "B2", topic: "travel" });
    expect(prompt).toMatch(/CEFR level is B2/);
    expect(prompt).toMatch(/travel/);
    expect(prompt).toMatch(/CORRECTIONS/);
  });

  it("falls back to free-chat instructions when no topic is provided", () => {
    const prompt = buildSystemPrompt({ level: "A1" });
    expect(prompt).toMatch(/No fixed topic/);
  });
});
