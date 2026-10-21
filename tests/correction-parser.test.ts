import { describe, it, expect } from "vitest";
import {
  parseAssistantOutput,
  CORRECTION_DELIMITER_START,
  CORRECTION_DELIMITER_END,
} from "@/lib/ai/prompts/correctionInstructions";

describe("parseAssistantOutput", () => {
  it("returns the full text and null corrections when no delimiter is present", () => {
    const result = parseAssistantOutput("Sounds great! What did you do at the weekend?");
    expect(result.reply).toBe("Sounds great! What did you do at the weekend?");
    expect(result.corrections).toBeNull();
  });

  it("strips the corrections block and parses the JSON", () => {
    const raw = `Nice to hear that.

${CORRECTION_DELIMITER_START}
[{"original":"I goed home","corrected":"I went home","explanation":"'go' is irregular: past tense is 'went'."}]
${CORRECTION_DELIMITER_END}`;
    const result = parseAssistantOutput(raw);
    expect(result.reply).toBe("Nice to hear that.");
    expect(result.corrections).toEqual([
      {
        original: "I goed home",
        corrected: "I went home",
        explanation: "'go' is irregular: past tense is 'went'.",
      },
    ]);
  });

  it("handles missing end delimiter gracefully", () => {
    const raw = `Cool.

${CORRECTION_DELIMITER_START}
[{"original":"a","corrected":"the","explanation":"specific noun"}]`;
    const result = parseAssistantOutput(raw);
    expect(result.reply).toBe("Cool.");
    expect(result.corrections?.length).toBe(1);
  });

  it("returns null corrections for empty arrays", () => {
    const raw = `Reply.\n\n${CORRECTION_DELIMITER_START}\n[]\n${CORRECTION_DELIMITER_END}`;
    const result = parseAssistantOutput(raw);
    expect(result.corrections).toBeNull();
  });

  it("returns null corrections when JSON is invalid", () => {
    const raw = `Reply.\n\n${CORRECTION_DELIMITER_START}\nnot json\n${CORRECTION_DELIMITER_END}`;
    const result = parseAssistantOutput(raw);
    expect(result.reply).toBe("Reply.");
    expect(result.corrections).toBeNull();
  });

  it("filters malformed correction items", () => {
    const raw = `R.\n\n${CORRECTION_DELIMITER_START}\n[{"original":"x","corrected":"y","explanation":"z"},{"original":1}]\n${CORRECTION_DELIMITER_END}`;
    const result = parseAssistantOutput(raw);
    expect(result.corrections?.length).toBe(1);
    expect(result.corrections?.[0].original).toBe("x");
  });

  it("keeps corrections wrapped in a code fence with a trailing comma", () => {
    const raw = `Good point!

${CORRECTION_DELIMITER_START}
\`\`\`json
[{"original":"I am agree","corrected":"I agree","explanation":"'agree' is a verb.",},]
\`\`\`
${CORRECTION_DELIMITER_END}`;
    const result = parseAssistantOutput(raw);
    expect(result.reply).toBe("Good point!");
    expect(result.corrections?.[0].corrected).toBe("I agree");
  });
});
