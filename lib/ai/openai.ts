import OpenAI from "openai";

const clientCache = new Map<string, OpenAI>();

export interface OpenAIClientOptions {
  /** If provided, used instead of the OPENAI_API_KEY env var. */
  apiKey?: string | null;
}

export function getOpenAIClient(opts?: OpenAIClientOptions): OpenAI {
  const apiKey = opts?.apiKey ?? process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY is not set and no per-user key was supplied. Add a key in Settings or set the env var."
    );
  }
  const cached = clientCache.get(apiKey);
  if (cached) return cached;
  const client = new OpenAI({ apiKey });
  clientCache.set(apiKey, client);
  return client;
}

export const WHISPER_MODEL = "whisper-1";
export const TTS_MODEL = "tts-1";
export const TTS_VOICE = "nova";
