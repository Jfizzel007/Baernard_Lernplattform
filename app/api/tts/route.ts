import { NextRequest } from "next/server";
import {
  getOpenAIClient,
  TTS_INSTRUCTED_MODEL,
  TTS_MODEL,
  TTS_VOICE,
} from "@/lib/ai/openai";
import { UK_ACCENT_INSTRUCTIONS } from "@/lib/ai/prompts/ttsPrompts";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";
import { apiError } from "@/lib/api/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_TEXT_LENGTH = 4000;
const ALLOWED_VOICES = ["nova", "alloy", "echo", "fable", "onyx", "shimmer"] as const;
type Voice = (typeof ALLOWED_VOICES)[number];

interface TTSBody {
  text?: string;
  voice?: string;
  /** Playback speed in 0.5–1.5 range. Default 1.0. */
  speed?: number;
  /** "uk" | "us". Default "us" (OpenAI's natural bias). */
  accent?: "uk" | "us";
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const limited = rateLimit(user.id);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);

  let body: TTSBody;
  try {
    body = (await req.json()) as TTSBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const text = body.text?.trim();
  if (!text) {
    return Response.json({ error: "text is required" }, { status: 400 });
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return Response.json(
      { error: `text exceeds ${MAX_TEXT_LENGTH} characters` },
      { status: 413 }
    );
  }

  const voice: Voice =
    body.voice && (ALLOWED_VOICES as readonly string[]).includes(body.voice)
      ? (body.voice as Voice)
      : (TTS_VOICE as Voice);

  // Clamp speed defensively. OpenAI accepts 0.25–4.0 but anything outside
  // 0.5–1.5 either sounds robotic or runs past comprehension.
  const speed =
    typeof body.speed === "number" && Number.isFinite(body.speed)
      ? Math.max(0.5, Math.min(1.5, body.speed))
      : 1.0;

  const openaiKey = await getUserKey(user, "openai");
  if (!openaiKey) return missingKeyResponse("openai");

  try {
    const openai = getOpenAIClient({ apiKey: openaiKey });
    // tts-1 reads its input verbatim, so an accent hint prepended to the text
    // would be spoken aloud. The British accent runs on the instruction-
    // capable model instead; the default US voice stays on tts-1.
    const uk = body.accent === "uk";
    const speech = await openai.audio.speech.create({
      model: uk ? TTS_INSTRUCTED_MODEL : TTS_MODEL,
      voice,
      input: text,
      response_format: "mp3",
      speed,
      ...(uk ? { instructions: UK_ACCENT_INSTRUCTIONS } : {}),
    });
    const arrayBuffer = await speech.arrayBuffer();
    return new Response(arrayBuffer, {
      headers: {
        "content-type": "audio/mpeg",
        "cache-control": "private, max-age=300",
      },
    });
  } catch (err) {
    return apiError("tts", err, "TTS failed", 502);
  }
}
