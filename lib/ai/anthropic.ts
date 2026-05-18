import Anthropic from "@anthropic-ai/sdk";

// Phase-1 had one shared client cached at module level (single user, single
// env key). Phase-2 BYOK passes a per-user `apiKey` — caching is now per-key
// in a small map so each user's connection pool stays separate.
const clientCache = new Map<string, Anthropic>();

export interface AnthropicClientOptions {
  /** If provided, used instead of the ANTHROPIC_API_KEY env var. */
  apiKey?: string | null;
}

export function getAnthropicClient(opts?: AnthropicClientOptions): Anthropic {
  const apiKey = opts?.apiKey ?? process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set and no per-user key was supplied. Add a key in Settings or set the env var."
    );
  }
  const cached = clientCache.get(apiKey);
  if (cached) return cached;
  const client = new Anthropic({ apiKey });
  clientCache.set(apiKey, client);
  return client;
}

export const CLAUDE_MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-4-7";
export const CLAUDE_FAST_MODEL = process.env.CLAUDE_FAST_MODEL ?? "claude-haiku-4-5";
