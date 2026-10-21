// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";
import { LIMITS } from "@/lib/api/limits";

/**
 * /api/vocab/extract turns a word picked in chat, reader or cloze into a
 * flashcard keyed by the model's lemma. Saving a word the learner already has
 * a card for must not overwrite that card — it may carry hand-curated notes
 * (false friends!) and weeks of review history. Prisma is replaced by a tiny
 * in-memory VocabCard table; the Anthropic client is mocked.
 */

interface UniqueWhere {
  userId_word: { userId: string; word: string };
}

interface UpsertArgs {
  where: UniqueWhere;
  update: Record<string, unknown>;
  create: Record<string, unknown>;
}

const db = vi.hoisted(() => {
  const cards = new Map<string, Record<string, unknown>>();
  const keyOf = (k: { userId: string; word: string }) => `${k.userId}:${k.word}`;
  const insert = (data: Record<string, unknown>) => {
    const row = { id: "new-card", ...data };
    cards.set(keyOf(row as unknown as { userId: string; word: string }), row);
    return row;
  };
  return {
    cards,
    anthropicCreate: vi.fn(),
    vocabCard: {
      findUnique: vi.fn(async ({ where }: { where: UniqueWhere }) =>
        cards.get(keyOf(where.userId_word)) ?? null
      ),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => insert(data)),
      // Prisma semantics: apply `update` to an existing row, else insert `create`.
      upsert: vi.fn(async ({ where, update, create }: UpsertArgs) => {
        const existing = cards.get(keyOf(where.userId_word));
        if (!existing) return insert(create);
        const row = { ...existing, ...update };
        cards.set(keyOf(where.userId_word), row);
        return row;
      }),
    },
  };
});

vi.mock("@/lib/db/client", () => ({ prisma: { vocabCard: db.vocabCard } }));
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
  getAnthropicClient: () => ({ messages: { create: db.anthropicCreate } }),
  CLAUDE_MODEL: "claude-test",
  CLAUDE_FAST_MODEL: "claude-test-fast",
}));

import { POST as extract } from "@/app/api/vocab/extract/route";

function post(body: unknown): NextRequest {
  return new Request("http://localhost/api/vocab/extract", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }) as unknown as NextRequest;
}

/** A Messages API response shaped like the SDK returns it. */
function reply(extraction: Record<string, string>) {
  return {
    id: "msg_test",
    type: "message",
    role: "assistant",
    model: "claude-test-fast",
    content: [{ type: "text", text: JSON.stringify(extraction) }],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: { input_tokens: 200, output_tokens: 80 },
  };
}

beforeEach(() => {
  db.cards.clear();
  db.anthropicCreate.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("saving a word that already has a card", () => {
  it("leaves the existing (hand-curated) card untouched and returns it", async () => {
    const curated = {
      id: "card-actually",
      userId: "u1",
      word: "actually",
      translation: "eigentlich, tatsächlich (NICHT aktuell!)",
      definition: "used to stress what is really true",
      exampleSentence: "Actually, I've never been to London.",
      cefrLevel: "B2",
      fsrsState: '{"reps":7,"stability":21.4}',
      nextReviewAt: "2026-11-02T00:00:00.000Z",
    };
    db.cards.set("u1:actually", { ...curated });
    // The model lemmatises "Actually" and suggests the false-friend reading.
    db.anthropicCreate.mockResolvedValueOnce(
      reply({
        word: "Actually",
        translation: "aktuell",
        definition: "at the present time",
        exampleSentence: "Actually, I'm busy.",
      })
    );

    const res = await extract(
      post({ word: "Actually", contextSentence: "Actually, I think you're right.", level: "A2" })
    );

    expect(res.status).toBe(200);
    expect((await res.json()).card).toEqual(curated);
    expect(db.cards.get("u1:actually")).toEqual(curated);
    expect(db.cards.size).toBe(1);
  });
});

describe("saving a new word", () => {
  it("creates the card under the trimmed, lower-cased lemma", async () => {
    db.anthropicCreate.mockResolvedValueOnce(
      reply({
        word: " Commute ",
        translation: "pendeln",
        definition: "to travel regularly between home and work",
        exampleSentence: "I commute by train.",
      })
    );
    const res = await extract(
      post({ word: "commuting", contextSentence: "She is commuting to Berlin.", level: "B1" })
    );
    expect(res.status).toBe(200);
    expect((await res.json()).card).toMatchObject({
      word: "commute",
      translation: "pendeln",
      cefrLevel: "B1",
    });
    expect(db.cards.has("u1:commute")).toBe(true);
  });

  it("does not store a card when the model returns an empty lemma", async () => {
    db.anthropicCreate.mockResolvedValueOnce(
      reply({ word: " ", translation: "pendeln", definition: "…", exampleSentence: "…" })
    );
    const res = await extract(post({ word: "commute", contextSentence: "I commute.", level: "B1" }));
    expect(res.status).toBe(502);
    expect(db.cards.size).toBe(0);
  });
});

describe("input bounds", () => {
  it("clips an over-long context to a window around the word instead of rejecting", async () => {
    db.anthropicCreate.mockResolvedValueOnce(
      reply({
        word: "serendipity",
        translation: "glücklicher Zufall",
        definition: "finding something good by chance",
        exampleSentence: "Meeting her was pure serendipity.",
      })
    );
    // E.g. a reader text without sentence punctuation, sent in full.
    const filler = "lorem ipsum ".repeat(2000);
    const res = await extract(
      post({
        word: "serendipity",
        contextSentence: `${filler}a happy serendipity ${filler}`,
        level: "C1",
      })
    );
    expect(res.status).toBe(200);
    const prompt: string = db.anthropicCreate.mock.calls[0][0].messages[0].content;
    expect(prompt).toContain("a happy serendipity");
    expect(prompt.length).toBeLessThan(LIMITS.vocabField + 1500);
  });

  it("accepts a whole corrected phrase from the chat's correction popover", async () => {
    db.anthropicCreate.mockResolvedValueOnce(
      reply({
        word: "go to the cinema",
        translation: "ins Kino gehen",
        definition: "to watch a film in a cinema",
        exampleSentence: "We went to the cinema.",
      })
    );
    const corrected =
      "Yesterday I went to the cinema with my two best friends and we saw a really good film about space travel.";
    expect(corrected.length).toBeGreaterThan(LIMITS.vocabWord);
    const res = await extract(
      post({ word: corrected, contextSentence: `Wrong: "…" → Right: "${corrected}".`, level: "B1" })
    );
    expect(res.status).toBe(200);
  });

  it("rejects an over-long word with 413 and a non-string context with 400", async () => {
    const tooLong = await extract(
      post({ word: "x".repeat(LIMITS.promptField + 1), contextSentence: "Hi.", level: "B1" })
    );
    expect(tooLong.status).toBe(413);
    const wrongType = await extract(post({ word: "hi", contextSentence: ["Hi."], level: "B1" }));
    expect(wrongType.status).toBe(400);
    expect(db.anthropicCreate).not.toHaveBeenCalled();
  });
});
