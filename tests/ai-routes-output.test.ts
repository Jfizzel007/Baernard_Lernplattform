// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";

/**
 * How the AI exercise generators treat the model's reply: a reply cut off at
 * max_tokens (or refused) must surface as a 502 carrying a stable `code`
 * instead of a JSON SyntaxError, and malformed exercises must never be stored.
 * Prisma, auth and the Anthropic client are mocked — no network, no DB.
 */

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  exerciseCreate: vi.fn(),
}));

vi.mock("@/lib/db/client", () => ({
  prisma: { exercise: { create: mocks.exerciseCreate } },
}));
vi.mock("@/lib/auth/requireUser", () => ({
  requireUser: async () => ({ id: "u1", cefrLevel: "B1" }),
  unauthorized: () => Response.json({ error: "unauthorized" }, { status: 401 }),
}));
vi.mock("@/lib/auth/rateLimit", () => ({
  rateLimit: () => ({ ok: true }),
  tooManyRequests: () => Response.json({ error: "rate_limited" }, { status: 429 }),
}));
vi.mock("@/lib/auth/userKeys", () => ({
  getUserKey: async () => "sk-ant-test",
  missingKeyResponse: () => Response.json({ error: "missing_anthropic_key" }, { status: 400 }),
}));
vi.mock("@/lib/ai/anthropic", () => ({
  getAnthropicClient: () => ({ messages: { create: mocks.create } }),
  CLAUDE_MODEL: "claude-test",
  CLAUDE_FAST_MODEL: "claude-test-fast",
}));

import { POST as generateReading } from "@/app/api/exercises/reading/route";
import { POST as generateCloze } from "@/app/api/exercises/cloze/route";

function post(body: unknown): NextRequest {
  return new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }) as unknown as NextRequest;
}

/** A Messages API response shaped like the SDK returns it. */
function reply(text: string, stopReason = "end_turn") {
  return {
    id: "msg_test",
    type: "message",
    role: "assistant",
    model: "claude-test-fast",
    content: [{ type: "text", text }],
    stop_reason: stopReason,
    stop_sequence: null,
    usage: { input_tokens: 500, output_tokens: 2048 },
  };
}

const readingContent = {
  cefrLevel: "C2",
  topic: "travel",
  passage: "In 1923 the expedition reached the valley after eleven days.",
  translation: "1923 erreichte die Expedition das Tal nach elf Tagen.",
  questions: [{ prompt: "When did they arrive?", expected: "in 1923" }],
};

function clozeReply(blank: Record<string, unknown>) {
  return reply(
    JSON.stringify({
      topic: "travel",
      cefrLevel: "A2",
      sentences: [
        {
          text: "Yesterday I ___ to Rome.",
          blanks: [blank],
          translation: "Gestern bin ich nach Rom gefahren.",
        },
      ],
    })
  );
}

beforeEach(() => {
  mocks.create.mockReset();
  mocks.exerciseCreate.mockReset();
  mocks.exerciseCreate.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
    id: "ex1",
    ...data,
  }));
  // The routes log the (expected) failures — keep the test output readable.
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("model replies that can't be used", () => {
  it("turns a reply cut off at max_tokens into a 502 with code ai_truncated", async () => {
    // A truncated generator reply: valid JSON right up to the cut.
    mocks.create.mockResolvedValueOnce(
      reply('{"cefrLevel":"C2","topic":"travel","passage":"In 1923 the expedition', "max_tokens")
    );
    const res = await generateReading(post({ level: "C2", topic: "travel" }));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "Generation failed", code: "ai_truncated" });
    expect(mocks.exerciseCreate).not.toHaveBeenCalled();
  });

  it("reports a refusal as ai_refused", async () => {
    mocks.create.mockResolvedValueOnce(reply("", "refusal"));
    const res = await generateReading(post({ level: "B1" }));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "Generation failed", code: "ai_refused" });
  });
});

describe("generator output validation", () => {
  it("stores a well-formed passage and leaves room for long C2 output", async () => {
    mocks.create.mockResolvedValueOnce(reply(JSON.stringify(readingContent)));
    const res = await generateReading(post({ level: "C2", topic: "travel" }));
    expect(res.status).toBe(200);
    expect(mocks.exerciseCreate).toHaveBeenCalledTimes(1);
    expect(mocks.create.mock.calls[0][0].max_tokens).toBeGreaterThanOrEqual(2048);
  });

  it("does not store a passage whose questions lack an expected answer", async () => {
    mocks.create.mockResolvedValueOnce(
      reply(JSON.stringify({ ...readingContent, questions: [{ prompt: "When did they arrive?" }] }))
    );
    const res = await generateReading(post({ level: "C2" }));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "Generation failed" });
    expect(mocks.exerciseCreate).not.toHaveBeenCalled();
  });

  it("rejects a multiple-choice blank whose options don't contain the answer", async () => {
    mocks.create.mockResolvedValueOnce(
      clozeReply({ answer: "went", options: ["go", "goes", "going", "gone"] })
    );
    const res = await generateCloze(post({ level: "A2", multipleChoice: true }));
    expect(res.status).toBe(502);
    expect(mocks.exerciseCreate).not.toHaveBeenCalled();
  });

  it("rejects a blank without an answer", async () => {
    mocks.create.mockResolvedValueOnce(clozeReply({ hint: "past of 'go'" }));
    const res = await generateCloze(post({ level: "A2" }));
    expect(res.status).toBe(502);
    expect(mocks.exerciseCreate).not.toHaveBeenCalled();
  });

  it("accepts options that differ from the answer only in case", async () => {
    mocks.create.mockResolvedValueOnce(
      clozeReply({ answer: "went", options: ["Went", "go", "goes", "gone"] })
    );
    const res = await generateCloze(post({ level: "A2", multipleChoice: true }));
    expect(res.status).toBe(200);
    expect(mocks.exerciseCreate).toHaveBeenCalledTimes(1);
  });
});
