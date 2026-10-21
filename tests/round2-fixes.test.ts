import { describe, it, expect, vi, afterEach } from "vitest";
import { formatRelative } from "@/lib/utils";
import { IRREGULAR_VERBS, presentParticiple } from "@/lib/grammar/irregularVerbs";

describe("formatRelative", () => {
  afterEach(() => vi.useRealTimers());

  it("renders future dates as future, in the UI language", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-21T12:00:00Z"));
    expect(formatRelative(new Date("2026-10-24T12:00:00Z"), "de")).toBe("in 3 Tagen");
    expect(formatRelative(new Date("2026-10-21T14:00:00Z"), "en")).toBe("in 2 hours");
  });

  it("renders past dates as past", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-21T12:00:00Z"));
    expect(formatRelative("2026-10-21T11:55:00Z", "de")).toBe("vor 5 Minuten");
    expect(formatRelative("2026-10-20T12:00:00Z", "en")).toBe("yesterday");
  });
});

describe("irregular verbs", () => {
  it("derives the -ing forms the rules can't", () => {
    expect(presentParticiple("be")).toBe("being");
    expect(presentParticiple("forget")).toBe("forgetting");
    expect(presentParticiple("run")).toBe("running");
    expect(presentParticiple("write")).toBe("writing");
    expect(presentParticiple("lie")).toBe("lying");
  });

  it("lists every verb once (duplicates broke React keys and drills)", () => {
    const names = IRREGULAR_VERBS.map((v) => v.infinitive);
    expect(new Set(names).size).toBe(names.length);
  });
});
