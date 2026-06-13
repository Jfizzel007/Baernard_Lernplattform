/**
 * Single source of truth for the app's security response headers.
 *
 * Used in two places:
 *   - next.config.ts `headers()` — stamps these onto every routed
 *     (page/API) response served by the app.
 *   - middleware.ts — stamps the same headers onto responses that
 *     short-circuit routing and therefore never reach next.config's
 *     headers(): the www→apex canonical redirect and the auth-gate
 *     redirects. (A bare Vercel/edge redirect carries none of these,
 *     which is why a scanner flags "missing headers" on www.* — handling
 *     the redirect in middleware lets us attach them.)
 *
 * This module is intentionally dependency-free (plain constants) so it
 * imports cleanly into next.config.ts at build-config time.
 */

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://hcaptcha.com https://*.hcaptcha.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://hcaptcha.com https://*.hcaptcha.com",
  "media-src 'self' blob:",
  "frame-src 'self' https://hcaptcha.com https://*.hcaptcha.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export const SECURITY_HEADERS: ReadonlyArray<{ key: string; value: string }> = [
  // Force HTTPS for two years, cover subdomains, declare preload eligibility.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // No legitimate reason to embed this app in an iframe.
  { key: "X-Frame-Options", value: "DENY" },
  // Don't let browsers guess Content-Type from file contents.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Strip path/query from cross-origin + downgrade referrers.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Microphone is needed for voice-journal + pronunciation; deny the rest.
  {
    key: "Permissions-Policy",
    value: "camera=(), geolocation=(), microphone=(self), interest-cohort=()",
  },
  // Isolate the browsing context; allow-popups keeps hCaptcha's popup working.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  // COEP intentionally omitted — require-corp breaks hCaptcha + external imgs.
  { key: "Content-Security-Policy", value: CSP },
];
