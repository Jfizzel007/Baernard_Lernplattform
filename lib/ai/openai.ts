import OpenAI from "openai";

// Strict BYOK — see lib/ai/anthropic.ts. No env-var fallback.
const clientCache = new Map<string, OpenAI>();

export interface OpenAIClientOptions {
  /** The user's decrypted OpenAI key (from getUserKey). */
  apiKey: string;
}

export function getOpenAIClient({ apiKey }: OpenAIClientOptions): OpenAI {
  if (!apiKey) {
    throw new Error("No OpenAI API key supplied. Resolve it with getUserKey() first.");
  }
  const cached = clientCache.get(apiKey);
  if (cached) return cached;
  const client = new OpenAI({ apiKey });
  clientCache.set(apiKey, client);
  return client;
}

export const WHISPER_MODEL = "whisper-1";
export const TTS_MODEL = "tts-1";
/** Used when a speaking instruction (accent) is needed — tts-1 has no instruction channel. */
export const TTS_INSTRUCTED_MODEL = "gpt-4o-mini-tts";
export const TTS_VOICE = "nova";
