// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

/**
 * Level-test generation: the model's output is validated before it is
 * saved, and level / pass threshold are set by the server.
 */

const mocks = vi.hoisted(() => ({
  create: vi.fn<(params: { max_tokens: number }) => Promise<unknown>>(),
  createTest: vi.fn<(args: { data: { content: string } }) => Promise<unknown>>(),
}));

vi.mock("@/lib/db/client", () => ({
  prisma: { levelTest: { create: mocks.createTest } },
}));
vi.mock("@/lib/auth/requireUser", () => ({
  requireUser: async () => ({ id: "u1" }),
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
  CLAUDE_MODEL: "claude-test",
  getAnthropicClient: () => ({ messages: { create: mocks.create } }),
}));

import { POST } from "@/app/api/level-test/route";

type RawItem = Record<string, unknown>;

/** A valid 16-item test in the prompt's 6/6/3/1 distribution. */
function validItems(): RawItem[] {
  return [
    ...Array.from({ length: 6 }, (_, i) => ({
      kind: "vocab_translate",
      prompt: `Translate: word${i}`,
      source: `word${i}`,
      expected: `Wort${i}`,
      direction: i < 3 ? "en_to_native" : "native_to_en",
    })),
    ...Array.from({ length: 6 }, (_, i) => ({
      kind: "cloze",
      prompt: `Sentence ${i} with a ___.`,
      expected: `gap${i}`,
      translation: `Satz ${i}`,
    })),
    ...Array.from({ length: 3 }, (_, i) => ({
      kind: "multiple_choice",
      prompt: `Question ${i}?`,
      options: ["a", "b", "c", "d"],
      expectedIndex: i,
      explanation: "weil",
    })),
    { kind: "sentence_order", prompt: "Reorder:", shuffled: ["coffee", "I", "drink"], expected: "I drink coffee." },
  ];
}

/** Overwrites fields of item `i`. */
const patch = (i: number, fields: RawItem) => (items: RawItem[]) =>
  items.map((item, k) => (k === i ? { ...item, ...fields } : item));

async function generate(output: unknown, stopReason = "end_turn") {
  mocks.create.mockResolvedValue({
    stop_reason: stopReason,
    usage: { output_tokens: 99 },
    content: [{ type: "text", text: JSON.stringify(output) }],
  });
  const res = await POST(
    new NextRequest("http://localhost/api/level-test", {
      method: "POST",
      body: JSON.stringify({ level: "B1" }),
    })
  );
  return { status: res.status, body: await res.json() };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.createTest.mockImplementation(async ({ data }) => ({ id: "t1", ...data }));
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("level-test generation", () => {
  it("saves a valid test with the requested level and the fixed 0.8 threshold", async () => {
    const items = patch(0, { junk: "dropped" })(validItems());
    const { status, body } = await generate({ cefrLevel: "C2", passThreshold: 0.5, items });

    expect(status).toBe(200);
    const saved = JSON.parse(mocks.createTest.mock.calls[0][0].data.content);
    expect(saved.cefrLevel).toBe("B1");
    expect(saved.passThreshold).toBe(0.8);
    expect(saved.items).toHaveLength(16);
    expect(saved.items[0]).not.toHaveProperty("junk");
    expect(body.test.content.passThreshold).toBe(0.8);
    expect(mocks.create.mock.calls[0][0].max_tokens).toBeGreaterThanOrEqual(4096);
  });

  it.each<[string, (items: RawItem[]) => RawItem[]]>([
    ["15 items", (items) => items.slice(1)],
    ["a choice key out of range", patch(12, { expectedIndex: 4 })],
    ["a missing choice key", patch(13, { expectedIndex: undefined })],
    ["duplicate options", patch(14, { options: ["a", "A", "b", "c"] })],
    ["a cloze item without an answer", patch(6, { expected: " " })],
    ["an empty prompt", patch(0, { prompt: "" })],
    ["no words to reorder", patch(15, { shuffled: [] })],
    ["an unknown item kind", patch(15, { kind: "essay" })],
  ])("rejects output with %s (502) and saves nothing", async (_label, mutate) => {
    const { status, body } = await generate({ items: mutate(validItems()) });

    expect(status).toBe(502);
    expect(body.error).toBe("Generation failed");
    expect(mocks.createTest).not.toHaveBeenCalled();
  });

  it("reports a cut-off reply as ai_truncated instead of a parse error", async () => {
    const { status, body } = await generate({ items: validItems() }, "max_tokens");

    expect(status).toBe(502);
    expect(body.code).toBe("ai_truncated");
    expect(mocks.createTest).not.toHaveBeenCalled();
  });
});
