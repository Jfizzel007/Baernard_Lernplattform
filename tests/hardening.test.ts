import { describe, it, expect } from "vitest";
import { recentTurns } from "@/lib/ai/chatHistory";
import { LIMITS, exceeds, isAcceptableImageUrl, isAcceptableTags } from "@/lib/api/limits";
import { SECURITY_HEADERS, buildCsp, createNonce } from "@/lib/security/headers";
import { staggerDueDates } from "@/lib/srs/dailyLimit";

describe("recentTurns (chat history window)", () => {
  const msgs = (roles: string[]) => roles.map((role, i) => ({ role, n: i }));

  it("keeps the newest turns in chronological order", () => {
    // Newest first, as the chat route queries them.
    const newestFirst = msgs(["assistant", "user", "assistant", "user"]).map((m, i) => ({
      ...m,
      n: 4 - i,
    }));
    expect(recentTurns(newestFirst).map((m) => m.n)).toEqual([1, 2, 3, 4]);
  });

  it("drops a leading assistant turn left over by the window cut", () => {
    const newestFirst = msgs(["assistant", "user", "assistant"]);
    const out = recentTurns(newestFirst, 3);
    expect(out[0].role).toBe("user");
    expect(out).toHaveLength(2);
  });

  it("returns nothing when only assistant turns are left", () => {
    expect(recentTurns(msgs(["assistant"]))).toEqual([]);
  });
});

describe("input limits", () => {
  it("flags over-long strings only", () => {
    expect(exceeds("x".repeat(LIMITS.chatMessage + 1), LIMITS.chatMessage)).toBe(true);
    expect(exceeds("hello", LIMITS.chatMessage)).toBe(false);
    expect(exceeds(undefined, 10)).toBe(false);
  });

  it("accepts generated image data URLs and https URLs", () => {
    expect(isAcceptableImageUrl("data:image/png;base64,iVBORw0KGgo=")).toBe(true);
    expect(isAcceptableImageUrl("https://example.com/a.png")).toBe(true);
    expect(isAcceptableImageUrl(null)).toBe(true);
  });

  it("rejects script URLs, HTML data URLs and oversized payloads", () => {
    expect(isAcceptableImageUrl("javascript:alert(1)")).toBe(false);
    expect(isAcceptableImageUrl("data:text/html;base64,PHNjcmlwdD4=")).toBe(false);
    expect(isAcceptableImageUrl("http://example.com/a.png")).toBe(false);
    expect(isAcceptableImageUrl("data:image/png;base64," + "A".repeat(LIMITS.imageUrl))).toBe(false);
  });

  it("limits tag count and length", () => {
    expect(isAcceptableTags(["travel", "b1"])).toBe(true);
    expect(isAcceptableTags(Array(LIMITS.tagCount + 1).fill("x"))).toBe(false);
    expect(isAcceptableTags(["x".repeat(LIMITS.tagLength + 1)])).toBe(false);
    expect(isAcceptableTags("travel")).toBe(false);
  });
});

describe("security headers", () => {
  it("builds a nonce-based CSP without inline-script escape hatches", () => {
    const csp = buildCsp("abc123", false);
    const scriptSrc = csp.split("; ").find((d) => d.startsWith("script-src"))!;
    expect(scriptSrc).toContain("'nonce-abc123'");
    expect(scriptSrc).toContain("'strict-dynamic'");
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(scriptSrc).not.toContain("'unsafe-eval'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
  });

  it("lets the pronunciation badge fetch native samples", () => {
    const connect = buildCsp("n", false).split("; ").find((d) => d.startsWith("connect-src"))!;
    expect(connect).toContain("https://api.dictionaryapi.dev");
  });

  it("only allows eval in development (React Refresh)", () => {
    expect(buildCsp("n", true)).toContain("'unsafe-eval'");
  });

  it("mints a fresh random nonce per request", () => {
    const a = createNonce();
    expect(a).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(createNonce()).not.toBe(a);
  });

  it("keeps the static header set free of a (nonce-less) CSP", () => {
    const keys = SECURITY_HEADERS.map((h) => h.key);
    expect(keys).toContain("Strict-Transport-Security");
    expect(keys).not.toContain("Content-Security-Policy");
  });
});

describe("staggerDueDates", () => {
  it("makes today's batch due immediately, the next batch a day later", () => {
    const now = new Date("2026-10-21T10:00:30Z");
    const due = staggerDueDates(20, now, 15);
    for (const d of due.slice(0, 15)) expect(d.getTime()).toBeLessThanOrEqual(now.getTime());
    for (const d of due.slice(15)) {
      expect(d.getTime()).toBeGreaterThan(now.getTime() + 22 * 3_600_000);
    }
  });
});
