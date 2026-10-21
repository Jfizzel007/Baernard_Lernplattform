import { describe, it, expect } from "vitest";
import { computeStreak } from "@/lib/streak";
import { shiftDayKey } from "@/lib/time";

const TODAY = "2026-10-21";
const NOW = new Date(`${TODAY}T10:00:00Z`);

/** Midday review on the day `offset` days from today (negative = past). */
function review(offset: number): Date {
  return new Date(`${shiftDayKey(TODAY, offset)}T10:00:00Z`);
}

/** Reviews on every day from `from` to `to` days relative to today. */
function run(from: number, to: number): Date[] {
  const out: Date[] = [];
  for (let d = from; d <= to; d++) out.push(review(d));
  return out;
}

describe("computeStreak", () => {
  it("counts consecutive days ending today", () => {
    const s = computeStreak(run(-2, 0), NOW);
    expect(s.current).toBe(3);
    expect(s.reviewedToday).toBe(true);
  });

  it("keeps the streak alive while today is still open", () => {
    const s = computeStreak(run(-3, -1), NOW);
    expect(s.current).toBe(3);
    expect(s.reviewedToday).toBe(false);
  });

  it("bridges a single missed day with a freeze earned before the gap", () => {
    // 10-day run, skipped the day before yesterday, reviewed yesterday + today.
    const s = computeStreak([...run(-12, -3), ...run(-1, 0)], NOW);
    expect(s.current).toBe(12);
    expect(s.freezesUsed).toBe(1);
  });

  it("does not break the streak the morning after a skipped day", () => {
    // 10-day run, missed yesterday, haven't reviewed yet today.
    const s = computeStreak(run(-11, -2), NOW);
    expect(s.current).toBe(10);
    expect(s.freezesUsed).toBe(1);
    expect(s.freezesAvailable).toBe(0);
  });

  it("breaks when no freeze has been earned yet", () => {
    const s = computeStreak([...run(-7, -3), review(0)], NOW);
    expect(s.current).toBe(1);
  });

  it("breaks on two missed days in a row", () => {
    const s = computeStreak([...run(-14, -3), review(0)], NOW);
    expect(s.current).toBe(1);
    expect(s.longest).toBe(12);
  });

  it("buckets by German time — 00:30 CEST counts for that German day", () => {
    const s = computeStreak([new Date("2026-10-20T22:30:00Z")], NOW);
    expect(s.reviewedToday).toBe(true);
  });
});
