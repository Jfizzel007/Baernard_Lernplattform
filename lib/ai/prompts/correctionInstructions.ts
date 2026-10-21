import { parseLooseJson } from "@/lib/ai/jsonParse";

export const CORRECTION_DELIMITER_START = "---CORRECTIONS---";
export const CORRECTION_DELIMITER_END = "---END_CORRECTIONS---";

export const CORRECTION_INSTRUCTIONS = `Correction protocol — VERY IMPORTANT:

After your natural reply, look at the learner's most recent message. If it contains grammar, spelling, word-choice, or natural-usage mistakes, append a correction block at the very end of your response in this exact format:

${CORRECTION_DELIMITER_START}
[{"original":"the exact phrase from the learner","corrected":"the natural English version","explanation":"a one-sentence reason in simple English (and the learner's native language for A1/A2)"}]
${CORRECTION_DELIMITER_END}

Rules for the correction block:
- Only include it when there ARE mistakes. If the learner's message is fine, omit the block entirely.
- The JSON array must be valid JSON (no trailing commas, double quotes only).
- 1 to 3 items maximum — focus on the most important mistakes, not every nitpick.
- Don't correct minor capitalization or punctuation in casual chat.
- Don't repeat the corrections in your natural reply — the UI shows them separately.

If you include the block, it must be the LAST thing in your response, with nothing after the closing delimiter.`;

export interface ParsedCorrection {
  original: string;
  corrected: string;
  explanation: string;
}

export interface ParsedAssistantOutput {
  reply: string;
  corrections: ParsedCorrection[] | null;
}

export function parseAssistantOutput(raw: string): ParsedAssistantOutput {
  const startIdx = raw.indexOf(CORRECTION_DELIMITER_START);
  if (startIdx === -1) {
    return { reply: raw.trim(), corrections: null };
  }
  const reply = raw.slice(0, startIdx).trim();
  const endIdx = raw.indexOf(CORRECTION_DELIMITER_END, startIdx);
  const jsonRaw =
    endIdx === -1
      ? raw.slice(startIdx + CORRECTION_DELIMITER_START.length).trim()
      : raw.slice(startIdx + CORRECTION_DELIMITER_START.length, endIdx).trim();

  let corrections: ParsedCorrection[] | null = null;
  try {
    // Lenient parse: the model sometimes wraps the block in code fences or
    // leaves a trailing comma — strict JSON.parse silently dropped those
    // corrections (and with them the mistake statistics).
    const parsed = parseLooseJson<unknown>(jsonRaw);
    if (Array.isArray(parsed)) {
      corrections = parsed
        .filter(
          (c): c is ParsedCorrection =>
            c &&
            typeof c.original === "string" &&
            typeof c.corrected === "string" &&
            typeof c.explanation === "string"
        )
        .slice(0, 5);
      if (corrections.length === 0) corrections = null;
    }
  } catch {
    console.warn("[corrections] unparseable correction block — dropped");
    corrections = null;
  }

  return { reply, corrections };
}
