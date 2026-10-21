import type Anthropic from "@anthropic-ai/sdk";

/** Why a model response can't be used as-is. */
export type AiOutputErrorCode = "ai_truncated" | "ai_refused" | "ai_empty";

/**
 * Thrown when a Messages API response is unusable. Routes catch it via
 * apiError(); the JSON error then carries `code` so logs (and, if wanted,
 * the UI) can tell a cut-off answer from a genuine failure.
 */
export class AiOutputError extends Error {
  constructor(
    public readonly code: AiOutputErrorCode,
    message: string
  ) {
    super(message);
    this.name = "AiOutputError";
  }
}

/**
 * Returns the concatenated text of a model response, or throws when it
 * can't be trusted:
 *   - stop_reason "max_tokens": the JSON/answer was cut off mid-way — a
 *     parse error further down would hide the real cause;
 *   - stop_reason "refusal": the model declined;
 *   - no text at all.
 */
export function messageText(result: Anthropic.Message, tag: string): string {
  if (result.stop_reason === "max_tokens") {
    console.error(
      `[${tag}] output truncated at max_tokens (${result.usage.output_tokens} tokens)`
    );
    throw new AiOutputError("ai_truncated", "Model output was truncated");
  }
  if (result.stop_reason === "refusal") {
    console.error(`[${tag}] model refused`);
    throw new AiOutputError("ai_refused", "Model refused the request");
  }
  const text = result.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  if (!text.trim()) throw new AiOutputError("ai_empty", "Model returned no text");
  return text;
}
