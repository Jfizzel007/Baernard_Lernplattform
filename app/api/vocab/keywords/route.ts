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
  buildKeywordExtractorPrompt,
  type KeywordSuggestion,
} from "@/lib/ai/prompts/keywordExtractorPrompt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ExtractBody {
  text: string;
  level?: string;
  count?: number;
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const limited = rateLimit(user.id);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);
  let body: ExtractBody;
  try {
    body = (await req.json()) as ExtractBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (typeof body.text !== "string" || !body.text.trim()) {
    return Response.json({ error: "text is required" }, { status: 400 });
  }
  if (exceeds(body.text, LIMITS.keywordSourceText)) {
    return tooLong("text", LIMITS.keywordSourceText);
  }
  const level: CefrLevel = isCefrLevel(body.level)
    ? body.level
    : isCefrLevel(user.cefrLevel)
      ? user.cefrLevel
      : "B1";

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let suggestions: KeywordSuggestion[];
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_FAST_MODEL,
      // Up to 5 suggestions with definition, example and a German reason.
      max_tokens: 2048,
      messages: [
        {
          role: "user",
          content: buildKeywordExtractorPrompt({
            level,
            text: body.text,
            count: Math.max(1, Math.min(5, body.count ?? 3)),
          }),
        },
      ],
    });
    const text = messageText(result, "vocab/keywords");
    const parsed = parseJson(text);
    suggestions = parsed;
  } catch (err) {
    return apiError("vocab/keywords", err, "Extraction failed", 502);
  }

  return Response.json({ suggestions, level });
}

function parseJson(raw: string): KeywordSuggestion[] {
  const parsed = parseLooseJson<{ suggestions: unknown[] }>(raw);
  if (!parsed || !Array.isArray(parsed.suggestions)) {
    throw new Error("Keyword extractor returned an unexpected shape");
  }
  return parsed.suggestions.filter(
    (s: unknown): s is KeywordSuggestion =>
      !!s &&
      typeof (s as KeywordSuggestion).word === "string" &&
      typeof (s as KeywordSuggestion).translation === "string" &&
      typeof (s as KeywordSuggestion).definition === "string" &&
      typeof (s as KeywordSuggestion).exampleSentence === "string"
  );
}
