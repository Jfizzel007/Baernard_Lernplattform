/**
 * Single source of truth for the app's security response headers.
 *
 * Two layers:
 *   - SECURITY_HEADERS (static) — next.config.ts `headers()` stamps these
 *     onto every response, including static assets the middleware skips.
 *   - buildCsp(nonce) — the Content-Security-Policy is per-request because
 *     it carries a fresh script nonce. middleware.ts generates the nonce,
 *     forwards it to Next (which tags its own <script> tags with it) and
 *     sets the header on the response. Redirects that short-circuit in
 *     middleware get both layers via the same helpers.
 *
 * This module is intentionally dependency-free (plain constants/functions)
 * so it imports cleanly into next.config.ts at build-config time and into
 * the Edge middleware.
 */

const HCAPTCHA = ["https://hcaptcha.com", "https://*.hcaptcha.com"];

/**
 * Strict nonce-based CSP. Only scripts carrying this request's nonce run;
 * 'strict-dynamic' lets those scripts load further chunks (Next's lazy
 * chunks, the hCaptcha loader). 'self' + the hCaptcha hosts are a fallback
 * for browsers without 'strict-dynamic' support and are ignored otherwise.
 * No 'unsafe-inline' for scripts: an injected <script> or on*= handler
 * cannot execute even if some text ever slipped past React's escaping.
 *
 * Dev only: React Refresh needs eval, so 'unsafe-eval' is added there.
 */
export function buildCsp(
  nonce: string,
  isDev: boolean = process.env.NODE_ENV === "development"
): string {
  return [
    "default-src 'self'",
    [
      "script-src 'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      ...HCAPTCHA,
      ...(isDev ? ["'unsafe-eval'"] : []),
    ].join(" "),
    // Tailwind/Radix/Next inject inline style attributes — scripts are the
    // XSS vector that matters, styles stay permissive.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    [
      "connect-src 'self'",
      "https://*.supabase.co",
      "wss://*.supabase.co",
      // Native pronunciation samples (PronunciationBadge fetches them as blobs).
      "https://api.dictionaryapi.dev",
      ...HCAPTCHA,
    ].join(" "),
    "media-src 'self' blob:",
    `frame-src 'self' ${HCAPTCHA.join(" ")}`,
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

/** 128-bit random nonce, base64 — works in both Edge and Node runtimes. */
export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

export const SECURITY_HEADERS: ReadonlyArray<{ key: string; value: string }> = [
  // Force HTTPS for two years, cover subdomains, declare preload eligibility.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // No legitimate reason to embed this app in an iframe (CSP frame-ancestors
  // covers modern browsers; XFO covers old ones).
  { key: "X-Frame-Options", value: "DENY" },
  // Don't let browsers guess Content-Type from file contents.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Strip path/query from cross-origin + downgrade referrers.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Microphone is needed for voice-journal + pronunciation; deny the rest.
  {
    key: "Permissions-Policy",
    value:
      "camera=(), geolocation=(), microphone=(self), payment=(), usb=(), interest-cohort=()",
  },
  // Isolate the browsing context; allow-popups keeps hCaptcha's popup working.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  // COEP intentionally omitted — require-corp breaks hCaptcha + external imgs.
];
