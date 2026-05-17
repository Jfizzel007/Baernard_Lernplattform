/**
 * Per-user in-memory rate limit for AI endpoints. Lives in Lambda memory, so
 * it resets on cold start — that's acceptable for Phase 1 (the user-only). Phase 2
 * with multiple users should swap this for Upstash/Redis so counts are shared
 * across Lambda instances.
 *
 * The goal isn't security — `requireUser()` is the auth gate. This is purely a
 * cost guardrail: a runaway client loop or a forgotten auto-refresh tab can
 * burn through Anthropic credits in minutes. 30 requests per 60s is plenty for
 * normal study sessions and catches obvious abuse.
 */

const WINDOW_MS = 60_000;
const DEFAULT_MAX = 30;

const hits = new Map<string, number[]>();

export function rateLimit(
  userId: string,
  max: number = DEFAULT_MAX,
  windowMs: number = WINDOW_MS
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const stamps = (hits.get(userId) ?? []).filter((t) => t > cutoff);
  if (stamps.length >= max) {
    const oldest = stamps[0];
    return { ok: false, retryAfterSec: Math.ceil((oldest + windowMs - now) / 1000) };
  }
  stamps.push(now);
  hits.set(userId, stamps);
  return { ok: true };
}

/** Standard 429 response shape used by rate-limited routes. */
export function tooManyRequests(retryAfterSec: number) {
  return Response.json(
    { error: "rate_limited", retryAfterSec },
    { status: 429, headers: { "retry-after": String(retryAfterSec) } }
  );
}
