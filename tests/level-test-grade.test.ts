// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { LIMITS } from "@/lib/api/limits";

/**
 * Level-test grading: multiple choice is graded in code from the stored key,
 * the model only judges free-text items, and score / pass verdict are
 * computed on the server against the fixed 80 % threshold.
 */

const mocks = vi.hoisted(() => ({
  create: vi.fn<(params: { max_tokens: number; messages: { content: string }[] }) => Promise<unknown>>(),
  findTest: vi.fn(),
  createAttempt: vi.fn(),
  findAchievement: vi.fn(),
  createAchievement: vi.fn(),
  updateAchievement: vi.fn(),
}));

vi.mock("@/lib/db/client", () => {
  const tx = {
    levelTestAttempt: { create: mocks.createAttempt },
    levelAchievement: {
      findUnique: mocks.findAchievement,
      create: mocks.createAchievement,
      update: mocks.updateAchievement,
    },
  };
  return {
    prisma: {
      levelTest: { findFirst: mocks.findTest },
      $transaction: (fn: (client: typeof tx) => Promise<unknown>) => fn(tx),
    },
  };
});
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

import { POST } from "@/app/api/level-test/[id]/grade/route";

// Items 0–1 are multiple choice (key: index 1), items 2–4 are free text.
const ITEMS = [
  {
    kind: "multiple_choice",
    prompt: "She ___ to work by bus.",
    options: ["go", "goes", "going", "gone"],
    expectedIndex: 1,
    explanation: "3. Person Singular: goes",
  },
  {
    kind: "multiple_choice",
    prompt: "I have lived here ___ 2010.",
    options: ["for", "since", "from", "at"],
    expectedIndex: 1,
    explanation: "since + Zeitpunkt",
  },
  { kind: "cloze", prompt: "Yesterday I ___ home.", expected: "went", translation: "Gestern ging ich heim." },
  { kind: "vocab_translate", prompt: "Translate to German: 'apple'", source: "apple", expected: "Apfel", direction: "en_to_native" },
  { kind: "sentence_order", prompt: "Reorder:", shuffled: ["coffee", "I", "drink"], expected: "I drink coffee." },
];

function storeTest(passThreshold = 0.8, items: unknown[] = ITEMS) {
  mocks.findTest.mockResolvedValue({
    id: "t1",
    userId: "u1",
    cefrLevel: "A2",
    content: JSON.stringify({ cefrLevel: "A2", passThreshold, items }),
  });
}

/** A Messages API reply whose text is `body` as JSON. */
function modelReply(body: unknown, stopReason = "end_turn") {
  return {
    stop_reason: stopReason,
    usage: { output_tokens: 42 },
    content: [{ type: "text", text: JSON.stringify(body) }],
  };
}

/** Grader output with the given verdicts for the free-text items 2, 3, 4. */
function verdicts(correct: boolean[], extra: Record<string, unknown> = {}) {
  return modelReply({
    perItem: correct.map((c, k) => ({ index: k + 2, correct: c, feedback: "ok" })),
    summary: "Solide Leistung.",
    strengths: ["Wortschatz"],
    weaknesses: [],
    ...extra,
  });
}

async function grade(answers: unknown) {
  const res = await POST(
    new NextRequest("http://localhost/api/level-test/t1/grade", {
      method: "POST",
      body: JSON.stringify({ answers }),
    }),
    { params: Promise.resolve({ id: "t1" }) }
  );
  return { status: res.status, body: await res.json() };
}

function graderPrompt(): string {
  return mocks.create.mock.calls[0][0].messages[0].content;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.findAchievement.mockResolvedValue(null);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("level-test grading", () => {
  it("grades multiple choice in code, whatever the model claims", async () => {
    storeTest();
    // The model calls everything right — including a score and verdict.
    mocks.create.mockResolvedValue(verdicts([true, true, true], { score: 1, passed: true }));
    // Item 0: picked "go" (index 0), key is "goes" (index 1).
    const { status, body } = await grade(["0", "1", "went", "Apfel", "I drink coffee"]);

    expect(status).toBe(200);
    expect(body.grade.perItem[0]).toMatchObject({
      correct: false,
      userAnswer: "go",
      expected: "goes",
      choice: { chosen: 0, expected: 1 },
      feedback: "3. Person Singular: goes",
    });
    expect(body.grade.perItem[1]).toMatchObject({ correct: true, choice: { chosen: 1, expected: 1 } });
    // The grader sees the picked option's text, never the bare index.
    expect(graderPrompt()).toContain('"userAnswer": "go"');
    expect(graderPrompt()).not.toContain('"userAnswer": "0"');
  });

  it("computes the score on the server from the per-item results", async () => {
    storeTest();
    mocks.create.mockResolvedValue(verdicts([false, true, false], { score: 0.95, passed: true }));
    // Both choices right, 1 of 3 free-text items right → 3/5.
    const { body } = await grade(["1", "1", "goed", "Apfel", "coffee I drink"]);

    expect(body.grade.score).toBe(0.6);
    expect(body.grade.passed).toBe(false);
    expect(mocks.createAttempt).toHaveBeenCalledWith({
      data: expect.objectContaining({ score: 0.6, passed: false }),
    });
    expect(mocks.createAchievement).not.toHaveBeenCalled();
  });

  it("uses a fixed 0.8 threshold, ignoring one stored with the test", async () => {
    storeTest(0.5); // older rows carry the model's own passThreshold
    mocks.create.mockResolvedValue(verdicts([true, true, false]));
    const below = await grade(["0", "1", "went", "Apfel", "coffee I drink"]); // 3/5
    expect(below.body.grade).toMatchObject({ score: 0.6, passed: false, passThreshold: 0.8 });
    expect(mocks.createAchievement).not.toHaveBeenCalled();

    mocks.create.mockResolvedValue(verdicts([true, true, true]));
    const exact = await grade(["0", "1", "went", "Apfel", "I drink coffee"]); // 4/5
    expect(exact.body.grade).toMatchObject({ score: 0.8, passed: true, passThreshold: 0.8 });
    expect(mocks.createAchievement).toHaveBeenCalledWith({
      data: { userId: "u1", cefrLevel: "A2", score: 0.8 },
    });
  });

  it.each([
    ["too few verdicts", [2, 3].map((index) => ({ index, correct: true, feedback: "" }))],
    ["a verdict for a multiple-choice item", [0, 3, 4].map((index) => ({ index, correct: true, feedback: "" }))],
    ["a non-boolean verdict", [2, 3, 4].map((index) => ({ index, correct: "yes", feedback: "" }))],
  ])("rejects grader output with %s (502) and saves nothing", async (_label, perItem) => {
    storeTest();
    mocks.create.mockResolvedValue(modelReply({ perItem, summary: "", strengths: [], weaknesses: [] }));
    const { status, body } = await grade(["1", "1", "went", "Apfel", "I drink coffee"]);

    expect(status).toBe(502);
    expect(body.error).toBe("Grading failed");
    expect(mocks.createAttempt).not.toHaveBeenCalled();
  });

  it("reports a cut-off grader reply as ai_truncated", async () => {
    storeTest();
    mocks.create.mockResolvedValue(modelReply({ perItem: [] }, "max_tokens"));
    const { status, body } = await grade(["1", "1", "went", "Apfel", "I drink coffee"]);

    expect(status).toBe(502);
    expect(body.code).toBe("ai_truncated");
    expect(mocks.create.mock.calls[0][0].max_tokens).toBeGreaterThanOrEqual(4096);
  });

  it("overrules the model on blank and exactly matching answers", async () => {
    storeTest();
    // Model: blank cloze "correct", exact sentence "wrong".
    mocks.create.mockResolvedValue(verdicts([true, true, false]));
    const { body } = await grade(["1", "1", "  ", "Apfel", "i drink coffee"]);

    expect(body.grade.perItem.map((r: { correct: boolean }) => r.correct)).toEqual([
      true,
      true,
      false,
      true,
      true,
    ]);
  });

  it("still grades a stored test that predates validation", async () => {
    // Legacy row: choice key out of range, no explanation/translation.
    storeTest(0.8, [
      { kind: "multiple_choice", prompt: "Pick one", options: ["cat", "dog"], expectedIndex: 5 },
      { kind: "cloze", prompt: "I ___ happy.", expected: "am" },
    ]);
    mocks.create.mockResolvedValue(
      modelReply({
        perItem: [0, 1].map((index) => ({ index, correct: true, feedback: "gut" })),
        summary: "Gut.",
        strengths: [],
        weaknesses: [],
      })
    );
    const { status, body } = await grade(["1", "am"]);

    expect(status).toBe(200);
    // Without a usable key the model judges the choice — by its text.
    expect(graderPrompt()).toContain('"userAnswer": "dog"');
    expect(body.grade.perItem[0]).toMatchObject({ correct: true, userAnswer: "dog" });
    expect(body.grade.score).toBe(1);
  });

  it("caps the answers payload and checks it against the item count", async () => {
    storeTest();
    const long = "x".repeat(LIMITS.answer + 1);
    expect((await grade(["1", "1", long, "Apfel", "I drink coffee"])).status).toBe(413);
    expect((await grade(Array(LIMITS.answerCount + 1).fill("1"))).status).toBe(413);
    expect((await grade("1,1,went")).status).toBe(400);
    expect((await grade(["1", "1"])).status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
