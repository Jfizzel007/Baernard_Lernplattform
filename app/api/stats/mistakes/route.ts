import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { isCefrLevel, type CefrLevel } from "@/lib/cefr";
import { getAnthropicClient, CLAUDE_FAST_MODEL } from "@/lib/ai/anthropic";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";
import { parseLooseJson } from "@/lib/ai/jsonParse";
import { messageText } from "@/lib/ai/messageText";
import { apiError } from "@/lib/api/errors";
import {
  buildMistakePatternsPrompt,
  type MistakePatternsReport,
} from "@/lib/ai/prompts/mistakePatternsPrompt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CorrectionItem {
  original: string;
  corrected: string;
  explanation: string;
}

export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorized();
  const limited = rateLimit(user.id);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);

  // Pull all messages with corrections — these are user messages where the
  // assistant flagged mistakes. Each corrections JSON is an array.
  const messages = await prisma.message.findMany({
    where: {
      conversation: { userId: user.id },
      corrections: { not: null },
    },
    orderBy: { createdAt: "asc" },
    select: { corrections: true },
  });

  const flat: CorrectionItem[] = [];
  for (const m of messages) {
    if (!m.corrections) continue;
    try {
      const arr = JSON.parse(m.corrections) as CorrectionItem[];
      if (Array.isArray(arr)) {
        for (const c of arr) {
          if (
            c &&
            typeof c.original === "string" &&
            typeof c.corrected === "string" &&
            typeof c.explanation === "string"
          ) {
            flat.push(c);
          }
        }
      }
    } catch {
      // ignore corrupted entries
    }
  }

  if (flat.length === 0) {
    return Response.json(
      {
        report: {
          totalMistakes: 0,
          patterns: [],
          summary: "",
        } satisfies MistakePatternsReport,
      },
      { headers: { "cache-control": "no-store" } }
    );
  }

  const level: CefrLevel = isCefrLevel(user.cefrLevel) ? user.cefrLevel : "B1";

  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");
  const anthropic = getAnthropicClient({ apiKey: anthropicKey });
  let report: MistakePatternsReport;
  try {
    const result = await anthropic.messages.create({
      model: CLAUDE_FAST_MODEL,
      // Up to 6 patterns, each with German description, examples and a fix.
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: buildMistakePatternsPrompt({ level, corrections: flat }),
        },
      ],
    });
    const text = messageText(result, "stats/mistakes");
    report = parseLooseJson<MistakePatternsReport>(text);
    if (!Array.isArray(report.patterns) || typeof report.totalMistakes !== "number") {
      throw new Error("Unexpected shape");
    }
  } catch (err) {
    return apiError("stats/mistakes", err, "Analysis failed", 502);
  }

  return Response.json(
    { report },
    { headers: { "cache-control": "no-store" } }
  );
}
