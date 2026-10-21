import Anthropic from "@anthropic-ai/sdk";

// Strict BYOK: every call runs on the signed-in user's own key, resolved by
// getUserKey() in the route handler. There is deliberately no fallback to a
// server env var — a missing key must never silently bill the platform owner.
// Clients are cached per key so each user's connection pool stays separate.
const clientCache = new Map<string, Anthropic>();

export interface AnthropicClientOptions {
  /** The user's decrypted Anthropic key (from getUserKey). */
  apiKey: string;
}

export function getAnthropicClient({ apiKey }: AnthropicClientOptions): Anthropic {
  if (!apiKey) {
    throw new Error("No Anthropic API key supplied. Resolve it with getUserKey() first.");
  }
  const cached = clientCache.get(apiKey);
  if (cached) return cached;
  const client = new Anthropic({ apiKey });
  clientCache.set(apiKey, client);
  return client;
}

export const CLAUDE_MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-4-7";
export const CLAUDE_FAST_MODEL = process.env.CLAUDE_FAST_MODEL ?? "claude-haiku-4-5";
