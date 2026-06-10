/**
 * Sanitizes a post-auth redirect target.
 *
 * The `?next=` query parameter is attacker-controllable: a phishing link
 * like `/auth/login?next=//evil.com/clone` would, without this guard, send
 * the user to evil.com *after* a successful Supabase sign-in — exactly when
 * their guard is down ("I just logged in to Bärnard, this must be safe").
 *
 * Rules:
 *   - Must start with a single "/" (a same-origin absolute path).
 *   - Must NOT start with "//" — browsers treat `//evil.com` as a
 *     protocol-relative URL and navigate cross-origin.
 *   - Must NOT start with "/\" — some browsers normalise backslashes to
 *     forward slashes, so `/\evil.com` can become `//evil.com`.
 *
 * Anything that fails falls back to "/".
 */
export function safeNext(target: string | null | undefined): string {
  if (!target) return "/";
  if (!target.startsWith("/")) return "/";
  if (target.startsWith("//")) return "/";
  if (target.startsWith("/\\")) return "/";
  return target;
}
