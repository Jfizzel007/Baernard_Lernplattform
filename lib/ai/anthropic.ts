import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null = null;

export function getAnthropicClient(): Anthropic {
  if (client) return client;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Add it to .env.local — see .env.local.example."
    );
  }
  client = new Anthropic({ apiKey });
  return client;
}

export const CLAUDE_MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-4-7";
export const CLAUDE_FAST_MODEL = process.env.CLAUDE_FAST_MODEL ?? "claude-haiku-4-5";
