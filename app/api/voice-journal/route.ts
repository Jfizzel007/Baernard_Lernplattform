import { NextRequest } from "next/server";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { isCefrLevel, type CefrLevel } from "@/lib/cefr";
import { getAnthropicClient, CLAUDE_FAST_MODEL } from "@/lib/ai/anthropic";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";
import { parseLooseJson } from "@/lib/ai/jsonParse";
import { messageText } from "@/lib/ai/messageText";
import { apiError } from "@/lib/api/errors";
import { LIMITS, exceeds, tooLong } from "@/lib/api/limits";
import {
  buildVoiceJournalPrompt,
  type VoiceJournalFeedback,
} from "@/lib/ai/prompts/voiceJournalPrompt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface FeedbackBody {
  transcript?: string;
  level?: string;
}

/**
 * POST /api/voice-journal
 *
 * The client transcribes audio via /api/transcribe (Whisper), then sends
 * the transcript here for coaching feedback. Two steps so we can reuse
 * the existing transcription pipeline for pronunciation drills too.
 */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const limited = rateLimit(user.id);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);
  let body: FeedbackBody;
  try {
    body = (await req.json()) as FeedbackBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const transcript = typeof body.transcript === "string" ? body.transcript.trim() : "";
  if (!transcript) {
    return Response.json({ error: "transcript is required" }, { status: 400 });
  }
  // A 2-minute recording transcribes to ~2k characters.
  if (exceeds(transcript, LIMITS.writingText)) {
    return tooLong("transcript", LIMITS.writingText);
  }

  const level: CefrLevel = isCefrLevel(body.level)
    ? body.level
    : isCefrLevel(user.cefrLevel)
      ? user.cefrLevel
      : "B1";

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let feedback: VoiceJournalFeedback;
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_FAST_MODEL,
      max_tokens: 2048,
      messages: [
        {
          role: "user",
          content: buildVoiceJournalPrompt({ level, transcript }),
        },
      ],
    });
    const text = messageText(result, "voice-journal");
    feedback = parseJson(text);
  } catch (err) {
    return apiError("voice-journal", err, "Coaching failed", 502);
  }

  return Response.json({ feedback });
}

function parseJson(raw: string): VoiceJournalFeedback {
  const parsed = parseLooseJson<VoiceJournalFeedback>(raw);
  if (
    !parsed ||
    typeof parsed.headline !== "string" ||
    !Array.isArray(parsed.issues) ||
    !Array.isArray(parsed.vocabUpgrades)
  ) {
    throw new Error("Voice journal feedback returned an unexpected shape");
  }
  return parsed as VoiceJournalFeedback;
}
