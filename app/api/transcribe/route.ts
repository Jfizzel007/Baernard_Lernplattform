import { NextRequest } from "next/server";
import { getOpenAIClient, WHISPER_MODEL } from "@/lib/ai/openai";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 25 * 1024 * 1024; // OpenAI's hard limit on Whisper

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const limited = rateLimit(user.id);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return Response.json({ error: "Expected multipart/form-data" }, { status: 400 });
  }

  const file = formData.get("audio");
  if (!(file instanceof File)) {
    return Response.json({ error: "Missing 'audio' file part" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "Audio file is too large (max 25 MB)" }, { status: 413 });
  }
  // MIME guard before paying for a Whisper call. Whisper would reject a
  // wrong-type file anyway, but the round-trip still costs us a request slot.
  if (file.type && !file.type.startsWith("audio/")) {
    return Response.json({ error: "File must be audio/*" }, { status: 415 });
  }

  const openaiKey = await getUserKey(user, "openai");
  if (!openaiKey) return missingKeyResponse("openai");

  try {
    const openai = getOpenAIClient({ apiKey: openaiKey });
    const result = await openai.audio.transcriptions.create({
      model: WHISPER_MODEL,
      file,
      language: "en",
      response_format: "json",
    });
    return Response.json({ text: result.text });
  } catch (err) {
    console.error("[transcribe] error", err);
    return Response.json(
      { error: err instanceof Error ? err.message : "Transcription failed" },
      { status: 502 }
    );
  }
}
