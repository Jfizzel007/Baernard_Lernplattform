// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";
import { LIMITS } from "@/lib/api/limits";

/**
 * Input caps on the AI routes: over-long input is rejected with 413 before
 * the user's API key is even looked up (so nothing is billed), while requests
 * shaped like the real UI's still go through. Prisma, auth and the AI clients
 * are mocked — no network, no DB.
 */

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  getUserKey: vi.fn(),
  findFirst: vi.fn(),
  exerciseCreate: vi.fn(),
  attemptCreate: vi.fn(),
  getOpenAIClient: vi.fn(),
}));

vi.mock("@/lib/db/client", () => ({
  prisma: {
    exercise: { findFirst: mocks.findFirst, create: mocks.exerciseCreate },
    exerciseAttempt: { create: mocks.attemptCreate },
  },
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
  getUserKey: mocks.getUserKey,
  missingKeyResponse: () => Response.json({ error: "missing_anthropic_key" }, { status: 400 }),
}));
vi.mock("@/lib/ai/anthropic", () => ({
  getAnthropicClient: () => ({ messages: { create: mocks.create } }),
  CLAUDE_MODEL: "claude-test",
  CLAUDE_FAST_MODEL: "claude-test-fast",
}));
vi.mock("@/lib/ai/openai", () => ({ getOpenAIClient: mocks.getOpenAIClient }));

import { POST as gradeWriting } from "@/app/api/exercises/writing/[id]/grade/route";
import { POST as gradeTranslation } from "@/app/api/exercises/translation/[id]/grade/route";
import { POST as gradeCloze } from "@/app/api/exercises/[id]/grade/route";
import { POST as generateCloze } from "@/app/api/exercises/cloze/route";
import { POST as generateListening } from "@/app/api/exercises/listening/route";
import { POST as coachVoiceJournal } from "@/app/api/voice-journal/route";
import { POST as extractKeywords } from "@/app/api/vocab/keywords/route";
import { POST as generateImage } from "@/app/api/vocab/image/route";

function post(body: unknown): NextRequest {
  return new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }) as unknown as NextRequest;
}

const params = (id: string) => ({ params: Promise.resolve({ id }) });
const tooLongFor = (max: number) => "x".repeat(max + 1);

/** A Messages API response shaped like the SDK returns it. */
function reply(payload: unknown) {
  return {
    id: "msg_test",
    type: "message",
    role: "assistant",
    model: "claude-test",
    content: [{ type: "text", text: JSON.stringify(payload) }],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: { input_tokens: 500, output_tokens: 300 },
  };
}

function storedExercise(type: string, content: unknown) {
  return { id: "ex1", userId: "u1", type, cefrLevel: "B1", content: JSON.stringify(content) };
}

beforeEach(() => {
  for (const fn of Object.values(mocks)) fn.mockReset();
  mocks.getUserKey.mockResolvedValue("sk-ant-test");
  mocks.attemptCreate.mockResolvedValue({ id: "attempt1" });
  mocks.exerciseCreate.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
    id: "ex1",
    ...data,
  }));
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("writing grade", () => {
  const task = {
    cefrLevel: "B1",
    prompt: "Write an email to a friend about your weekend.",
    promptTranslation: "Schreibe eine E-Mail an einen Freund über dein Wochenende.",
    minWords: 80,
    maxWords: 130,
    tipsInNative: ["Benutze das Past Simple."],
  };

  it("rejects an over-long text with 413 before any lookup or AI call", async () => {
    const res = await gradeWriting(post({ text: tooLongFor(LIMITS.writingText) }), params("ex1"));
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({
      error: `text exceeds ${LIMITS.writingText} characters`,
    });
    expect(mocks.findFirst).not.toHaveBeenCalled();
    expect(mocks.getUserKey).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("still grades a text right at the limit, with room for the full rewrite", async () => {
    mocks.findFirst.mockResolvedValueOnce(storedExercise("writing", task));
    mocks.create.mockResolvedValueOnce(
      reply({
        overallScore: 0.7,
        scores: { grammar: 0.7, vocabulary: 0.7, organization: 0.7, taskCompletion: 0.7 },
        summary: "Gut gemacht.",
        improvedVersion: "Dear Tom, …",
        issues: [],
      })
    );
    const res = await gradeWriting(post({ text: "x".repeat(LIMITS.writingText) }), params("ex1"));
    expect(res.status).toBe(200);
    expect(mocks.create.mock.calls[0][0].max_tokens).toBe(4096);
  });
});

describe("graded answer sets", () => {
  const translation = {
    cefrLevel: "B1",
    topic: "everyday life",
    items: [{ german: "Ich bekomme ein Geschenk.", reference: "I get a present.", notes: "bekommen ≠ become" }],
  };

  it("rejects an over-long translation answer with 413 before the AI call", async () => {
    const res = await gradeTranslation(
      post({ answers: ["I get a present.", tooLongFor(LIMITS.answer)] }),
      params("ex1")
    );
    expect(res.status).toBe(413);
    expect(mocks.getUserKey).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("lets a full UI-sized translation set through", async () => {
    mocks.findFirst.mockResolvedValueOnce(storedExercise("translation", translation));
    mocks.create.mockResolvedValueOnce(
      reply({
        perItem: [{ userAnswer: "I get a present.", correct: true, score: 1, feedback: "Genau!" }],
        overallScore: 1,
        summary: "Super.",
      })
    );
    // The player sends one answer per item (at most 8), each a sentence.
    const answers = Array.from({ length: 8 }, () =>
      "Although it was raining heavily, we decided to walk to the station anyway."
    );
    const res = await gradeTranslation(post({ answers }), params("ex1"));
    expect(res.status).toBe(200);
    expect(mocks.create).toHaveBeenCalledTimes(1);
  });

  it("rejects an over-long cloze blank before the AI call", async () => {
    mocks.findFirst.mockResolvedValueOnce(
      storedExercise("cloze", {
        topic: "t",
        cefrLevel: "B1",
        sentences: [{ text: "I ___ home.", blanks: [{ answer: "go" }], translation: "…" }],
      })
    );
    const res = await gradeCloze(post({ answers: [[tooLongFor(LIMITS.answer)]] }), params("ex1"));
    expect(res.status).toBe(413);
    expect(mocks.getUserKey).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
  });
});

describe("generator prompt inputs", () => {
  it("rejects more focus words than LIMITS.focusWordCount", async () => {
    const focusWords = Array.from({ length: LIMITS.focusWordCount + 1 }, (_, i) => `word${i}`);
    const res = await generateCloze(post({ level: "B1", focusWords }));
    expect(res.status).toBe(413);
    expect(mocks.getUserKey).not.toHaveBeenCalled();
  });

  it("accepts the reader's 15-word drill and a grammar-reference focus", async () => {
    mocks.create.mockResolvedValueOnce(
      reply({
        topic: "everyday life",
        cefrLevel: "B1",
        sentences: [{ text: "She ___ here.", blanks: [{ answer: "works" }], translation: "…" }],
      })
    );
    const res = await generateCloze(
      post({
        level: "B1",
        focusWords: Array.from({ length: 15 }, (_, i) => `lemma${i}`),
        grammarFocus: {
          title: "Past Simple vs Present Perfect",
          explanation:
            "Classic German-speaker trap: Germans often use Perfekt where English needs the Past Simple, especially when a specific past time is mentioned.",
        },
      })
    );
    expect(res.status).toBe(200);
  });

  it("rejects a non-string topic with 400", async () => {
    const res = await generateListening(post({ level: "B1", topic: { evil: true } }));
    expect(res.status).toBe(400);
    expect(mocks.getUserKey).not.toHaveBeenCalled();
  });

  it.each<[string, () => Promise<Response>]>([
    ["cloze topic", () => generateCloze(post({ topic: tooLongFor(LIMITS.promptField) }))],
    [
      "cloze grammar focus",
      () =>
        generateCloze(
          post({ grammarFocus: { title: "x", explanation: tooLongFor(LIMITS.promptField) } })
        ),
    ],
    ["listening topic", () => generateListening(post({ topic: tooLongFor(LIMITS.promptField) }))],
    [
      "voice-journal transcript",
      () => coachVoiceJournal(post({ transcript: tooLongFor(LIMITS.writingText) })),
    ],
    [
      "keyword source text",
      () => extractKeywords(post({ text: tooLongFor(LIMITS.keywordSourceText) })),
    ],
    ["image word", () => generateImage(post({ word: tooLongFor(LIMITS.vocabWord) }))],
  ])("rejects an over-long %s with 413 before the key lookup", async (_field, call) => {
    const res = await call();
    expect(res.status).toBe(413);
    expect(mocks.getUserKey).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.getOpenAIClient).not.toHaveBeenCalled();
  });
});
