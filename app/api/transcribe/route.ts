import { NextRequest } from "next/server";
import { getOpenAIClient, WHISPER_MODEL } from "@/lib/ai/openai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 25 * 1024 * 1024; // OpenAI's hard limit on Whisper

export async function POST(req: NextRequest) {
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

  try {
    const openai = getOpenAIClient();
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
