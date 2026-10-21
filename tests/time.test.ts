import { describe, it, expect } from "vitest";
import { dayKey, daysBetween, shiftDayKey, startOfDay, startOfDayKey } from "@/lib/time";

describe("German calendar days on a UTC server", () => {
  it("files a 00:30 CEST review under the German day, not the UTC one", () => {
    expect(dayKey(new Date("2026-10-20T22:30:00Z"))).toBe("2026-10-21");
    expect(dayKey(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });

  it("finds local midnight in summer and winter time", () => {
    expect(startOfDayKey("2026-10-21").toISOString()).toBe("2026-10-20T22:00:00.000Z");
    expect(startOfDayKey("2026-12-01").toISOString()).toBe("2026-11-30T23:00:00.000Z");
  });

  it("handles both DST switch days", () => {
    // Spring forward happens at 02:00 — midnight is still CET (+1).
    expect(startOfDayKey("2026-03-29").toISOString()).toBe("2026-03-28T23:00:00.000Z");
    // Fall back happens at 03:00 — midnight is still CEST (+2).
    expect(startOfDayKey("2026-10-25").toISOString()).toBe("2026-10-24T22:00:00.000Z");
  });

  it("startOfDay lands on the same German day it was given", () => {
    const now = new Date("2026-10-20T23:15:00Z"); // 01:15 on the 21st in Berlin
    expect(startOfDay(now).toISOString()).toBe("2026-10-20T22:00:00.000Z");
  });

  it("does calendar arithmetic on day keys", () => {
    expect(shiftDayKey("2026-03-28", 1)).toBe("2026-03-29");
    expect(shiftDayKey("2026-01-01", -1)).toBe("2025-12-31");
    expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2);
  });
});
