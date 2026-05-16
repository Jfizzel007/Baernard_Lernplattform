import OpenAI from "openai";

let client: OpenAI | null = null;

export function getOpenAIClient(): OpenAI {
  if (client) return client;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY is not set. Add it to .env.local — see .env.local.example."
    );
  }
  client = new OpenAI({ apiKey });
  return client;
}

export const WHISPER_MODEL = "whisper-1";
export const TTS_MODEL = "tts-1";
export const TTS_VOICE = "nova";
