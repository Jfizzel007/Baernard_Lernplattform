import { NextRequest } from "next/server";
import { getOpenAIClient } from "@/lib/ai/openai";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";
import { apiError } from "@/lib/api/errors";
import { LIMITS, exceeds, tooLong } from "@/lib/api/limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CreateBody {
  word: string;
  definition?: string;
  cefrLevel?: string;
}

const STYLE_HINT =
  "Clean, friendly digital illustration with a single clear focal point. Plain background. No text, no letters, no labels.";

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const limited = rateLimit(user.id);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);
  let body: CreateBody;
  try {
    body = (await req.json()) as CreateBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (typeof body.word !== "string" || !body.word.trim()) {
    return Response.json({ error: "word is required" }, { status: 400 });
  }
  if (body.definition != null && typeof body.definition !== "string") {
    return Response.json({ error: "definition must be a string" }, { status: 400 });
  }
  // Same bounds as the card fields themselves (see /api/vocab); a card that
  // exceeds them couldn't be saved with the image anyway.
  if (exceeds(body.word, LIMITS.vocabWord)) return tooLong("word", LIMITS.vocabWord);
  if (exceeds(body.definition, LIMITS.vocabField)) {
    return tooLong("definition", LIMITS.vocabField);
  }

  const prompt = [
    `Illustration that clearly depicts the meaning of the English word "${body.word}".`,
    body.definition ? `Definition for context: ${body.definition}` : "",
    STYLE_HINT,
  ]
    .filter(Boolean)
    .join(" ");

  const openaiKey = await getUserKey(user, "openai");
  if (!openaiKey) return missingKeyResponse("openai");

  try {
    const openai = getOpenAIClient({ apiKey: openaiKey });
    const result = await openai.images.generate({
      // dall-e-3 produces clean illustrations and respects "no text" instructions reasonably well.
      model: "dall-e-3",
      prompt,
      size: "1024x1024",
      n: 1,
      // base64 lets us embed without persisting/managing a CDN. Costs slightly
      // more bytes in the database, but the user owns it.
      response_format: "b64_json",
    });
    const b64 = result.data?.[0]?.b64_json;
    if (!b64) {
      return Response.json({ error: "No image returned" }, { status: 502 });
    }
    const dataUrl = `data:image/png;base64,${b64}`;
    return Response.json({ imageUrl: dataUrl });
  } catch (err) {
    return apiError("vocab/image", err, "Image generation failed", 502);
  }
}
