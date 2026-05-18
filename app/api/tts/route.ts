import { NextRequest } from "next/server";
import { getOpenAIClient, TTS_MODEL, TTS_VOICE } from "@/lib/ai/openai";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";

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
  /** Accent hint baked into the prompt: "uk" | "us". Default "us" (OpenAI's natural bias). */
  accent?: "uk" | "us";
}

/**
 * The standard `tts-1` family doesn't expose accent control, so we steer it
 * by prefixing a one-line speaking instruction. The model honours these for
 * delivery cues — voice timbre stays the same but cadence/pronunciation
 * shifts toward the requested accent. Keeps the route on a stable model
 * without paying gpt-4o-mini-tts pricing.
 */
function applyAccent(text: string, accent?: "uk" | "us"): string {
  if (accent === "uk") {
    return `[Speak with a clear British English (Received Pronunciation) accent.] ${text}`;
  }
  return text; // "us" / undefined → leave OpenAI's default General American.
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
    const speech = await openai.audio.speech.create({
      model: TTS_MODEL,
      voice,
      input: applyAccent(text, body.accent),
      response_format: "mp3",
      speed,
    });
    const arrayBuffer = await speech.arrayBuffer();
    return new Response(arrayBuffer, {
      headers: {
        "content-type": "audio/mpeg",
        "cache-control": "private, max-age=300",
      },
    });
  } catch (err) {
    console.error("[tts] error", err);
    return Response.json(
      { error: err instanceof Error ? err.message : "TTS failed" },
      { status: 502 }
    );
  }
}
