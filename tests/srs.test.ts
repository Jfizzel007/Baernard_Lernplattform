import { describe, it, expect } from "vitest";
import {
  createNewCard,
  scheduleNext,
  serializeCard,
  deserializeCard,
} from "@/lib/srs/scheduler";

describe("SRS scheduler", () => {
  it("creates a card with a due date", () => {
    const card = createNewCard(new Date("2026-01-01T00:00:00Z"));
    expect(card.due).toBeInstanceOf(Date);
  });

  it("pushes the next review further out for higher ratings", () => {
    const initial = createNewCard(new Date("2026-01-01T00:00:00Z"));
    const reviewedAt = new Date("2026-01-02T00:00:00Z");
    const again = scheduleNext(initial, 1, reviewedAt);
    const easy = scheduleNext(initial, 4, reviewedAt);
    expect(easy.nextReviewAt.getTime()).toBeGreaterThan(again.nextReviewAt.getTime());
  });

  it("round-trips through serialize/deserialize", () => {
    const card = createNewCard(new Date("2026-01-01T00:00:00Z"));
    const restored = deserializeCard(serializeCard(card));
    expect(restored.due.getTime()).toBe(card.due.getTime());
  });
});
