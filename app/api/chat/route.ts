import { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { getAnthropicClient, CLAUDE_MODEL } from "@/lib/ai/anthropic";
import { getUserKey, missingKeyResponse } from "@/lib/auth/userKeys";
import { buildSystemPrompt } from "@/lib/ai/prompts/conversationSystemPrompt";
import {
  CORRECTION_DELIMITER_START,
  parseAssistantOutput,
} from "@/lib/ai/prompts/correctionInstructions";
import { isCefrLevel } from "@/lib/cefr";
import { CHAT_HISTORY_LIMIT, recentTurns } from "@/lib/ai/chatHistory";
import { LIMITS, exceeds, tooLong } from "@/lib/api/limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChatRequestBody {
  conversationId?: string;
  message: string;
  level: string;
  topic?: string;
}

export async function POST(req: NextRequest) {
  let body: ChatRequestBody;
  try {
    body = (await req.json()) as ChatRequestBody;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  if (typeof body.message !== "string" || !body.message.trim()) {
    return new Response(JSON.stringify({ error: "Empty message" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  if (exceeds(body.message, LIMITS.chatMessage)) {
    return tooLong("message", LIMITS.chatMessage);
  }
  // The topic is only stored when a conversation is created; the client
  // resends the stored topic on every turn, so don't lock existing threads
  // whose topic predates the cap.
  if (!body.conversationId && exceeds(body.topic, LIMITS.conversationTopic)) {
    return tooLong("topic", LIMITS.conversationTopic);
  }

  if (!isCefrLevel(body.level)) {
    return new Response(JSON.stringify({ error: "Invalid CEFR level" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  const user = await requireUser();
  if (!user) return unauthorized();
  const limited = rateLimit(user.id);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);

  // Resolve the key before touching the DB — otherwise every send without a
  // key would leave an empty conversation behind in the sidebar.
  const anthropicKey = await getUserKey(user, "anthropic");
  if (!anthropicKey) return missingKeyResponse("anthropic");

  let conversation;
  if (body.conversationId) {
    conversation = await prisma.conversation.findFirst({
      where: { id: body.conversationId, userId: user.id },
      include: {
        // Newest first so the take keeps the RECENT turns; recentTurns()
        // flips them back into chronological order below.
        // role asc breaks createdAt ties (older rows stored both turns of a
        // round with the same timestamp) so the assistant reply sorts first
        // here and lands after its user turn once reversed.
        messages: {
          orderBy: [{ createdAt: "desc" }, { role: "asc" }],
          take: CHAT_HISTORY_LIMIT,
        },
      },
    });
    if (!conversation) {
      return new Response(JSON.stringify({ error: "Conversation not found" }), {
        status: 404,
        headers: { "content-type": "application/json" },
      });
    }
  } else {
    conversation = await prisma.conversation.create({
      data: {
        userId: user.id,
        cefrLevel: body.level,
        topic: body.topic ?? null,
        title: deriveTitle(body.message),
      },
      include: { messages: true },
    });
  }

  // Reserve an id for the user turn but DON'T persist it yet — only commit
  // after the stream finishes successfully, so a Lambda crash or Anthropic
  // failure leaves no orphan user message that would confuse the next turn's
  // history and the streak/stats pipeline.
  const userMessageId = randomUUID();

  const history = recentTurns(conversation.messages).map((m) => ({
    role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
    content: m.content,
  }));
  history.push({ role: "user", content: body.message });

  // Conversations created in roleplay mode store their full scenario prompt
  // in `topic` with a "roleplay:" marker so we don't need a schema change.
  const storedTopic = conversation.topic;
  const isRoleplay = storedTopic?.startsWith("roleplay:") ?? false;
  const systemPrompt = buildSystemPrompt({
    level: body.level,
    topic: isRoleplay ? null : storedTopic,
    roleplay: isRoleplay ? (storedTopic ?? "").slice("roleplay:".length) : null,
  });

  const anthropic = getAnthropicClient({ apiKey: anthropicKey });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let fullText = "";
      let displayedLen = 0; // chars from fullText already sent to client
      let suppressed = false;

      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      send("meta", {
        conversationId: conversation.id,
        userMessageId,
      });

      try {
        const stream = anthropic.messages.stream({
          model: CLAUDE_MODEL,
          // Ceiling, not a target: a C1 reply plus the correction block can
          // exceed 600 tokens, and a cut-off block silently loses corrections.
          max_tokens: 1200,
          system: systemPrompt,
          messages: history,
        });

        for await (const event of stream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            fullText += event.delta.text;

            if (!suppressed) {
              const idx = fullText.indexOf(CORRECTION_DELIMITER_START);
              if (idx === -1) {
                // safe to flush all but the last few chars (in case the
                // delimiter is mid-stream split across tokens)
                const safeLen = Math.max(0, fullText.length - CORRECTION_DELIMITER_START.length);
                if (safeLen > displayedLen) {
                  const chunk = fullText.slice(displayedLen, safeLen);
                  displayedLen = safeLen;
                  send("delta", { text: chunk });
                }
              } else {
                // flush everything up to the delimiter, then suppress
                if (idx > displayedLen) {
                  const chunk = fullText.slice(displayedLen, idx);
                  displayedLen = idx;
                  send("delta", { text: chunk });
                }
                suppressed = true;
              }
            }
          }
        }

        // flush any remaining tail (case: no delimiter ever appeared)
        if (!suppressed && fullText.length > displayedLen) {
          send("delta", { text: fullText.slice(displayedLen) });
        }

        const final = await stream.finalMessage();
        if (final.stop_reason === "max_tokens" || final.stop_reason === "refusal") {
          console.warn(`[chat] reply ended with stop_reason=${final.stop_reason}`);
        }

        const parsed = parseAssistantOutput(fullText);

        // An empty reply (refusal, or output that starts with the correction
        // block) must not be stored: replaying an empty assistant turn makes
        // every later request in this conversation fail.
        if (!parsed.reply.trim()) {
          console.error("[chat] empty assistant reply — not persisting the turn");
          send("error", { message: "Unknown error from the language model." });
          return;
        }

        // Persist user turn + assistant turn + conversation bump in one atomic
        // write. If anything in the stream blew up, we'd have already entered
        // the catch block and nothing in here would run — the DB stays clean.
        // Explicit, strictly increasing timestamps: both rows are written in
        // one transaction, and a shared default now() would leave the order
        // of the two turns undefined.
        const userAt = new Date();
        const assistantAt = new Date(userAt.getTime() + 1);
        await prisma.$transaction([
          prisma.message.create({
            data: {
              id: userMessageId,
              createdAt: userAt,
              conversationId: conversation.id,
              role: "user",
              content: body.message,
              corrections: parsed.corrections
                ? JSON.stringify(parsed.corrections)
                : null,
            },
          }),
          prisma.message.create({
            data: {
              conversationId: conversation.id,
              role: "assistant",
              content: parsed.reply,
              createdAt: assistantAt,
            },
          }),
          prisma.conversation.update({
            where: { id: conversation.id },
            data: { updatedAt: new Date() },
          }),
        ]);

        send("done", {
          corrections: parsed.corrections,
          reply: parsed.reply,
        });
      } catch (err) {
        // Log full detail server-side; hand the client a stable generic
        // message. An AI-SDK 401 can fold a fragment of the user's own key
        // into err.message — never stream that to the browser.
        console.error("[chat] stream error", err);
        send("error", { message: "Unknown error from the language model." });
        // No DB rollback needed — the user turn isn't persisted until the
        // final transaction at the end of a successful stream.
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      "x-accel-buffering": "no",
    },
  });
}

function deriveTitle(firstMessage: string): string {
  const trimmed = firstMessage.trim().replace(/\s+/g, " ");
  return trimmed.length > 60 ? `${trimmed.slice(0, 57)}…` : trimmed;
}
