import type { NextConfig } from "next";

/**
 * Strict-but-practical Content-Security-Policy.
 *
 * Why each clause exists:
 *   - script 'unsafe-inline': layout.tsx ships an inline no-flash theme
 *     script. Moving it to a nonced script would need middleware-based
 *     header rewriting; tolerable trade-off for now.
 *   - script hcaptcha.com: loaded on /auth/* for bot protection.
 *   - style 'unsafe-inline': shadcn/Tailwind use inline `style=` attrs
 *     and the cssVars build pipeline can emit inline blocks.
 *   - img/media blob: TTS replies + recorded mic audio are served as
 *     Blob URLs. data: covers tiny inline icons / Tailwind backgrounds.
 *   - connect supabase.co + wss: pooled Postgres + realtime subscriptions.
 *   - connect hcaptcha.com: captcha widget callbacks.
 *   - frame hcaptcha.com: the actual captcha challenge iframe.
 *   - frame-ancestors 'none': clickjacking defence (also covered by
 *     X-Frame-Options: DENY below, but CSP is the modern hook).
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

const SECURITY_HEADERS = [
  // Force HTTPS for two years, signal subdomain coverage, and declare
  // eligibility for the HSTS preload list. The `preload` directive
  // alone doesn't enroll us — the user still has to submit example.com
  // at https://hstspreload.org/ once the header is live. Removal from
  // the preload list takes 9-12 months, so this is a soft long-term
  // commitment to HTTPS.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // No legitimate reason to embed this app in an iframe.
  { key: "X-Frame-Options", value: "DENY" },
  // Don't let browsers guess Content-Type based on file contents.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Strip the path/query from outgoing referrers on cross-origin and
  // downgrade-to-http requests; allow full referrer on same-origin.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Microphone is needed for the voice-journal + pronunciation drill;
  // everything else is denied. interest-cohort opts out of FLoC.
  {
    key: "Permissions-Policy",
    value: "camera=(), geolocation=(), microphone=(self), interest-cohort=()",
  },
  // Isolate the browsing context. `allow-popups` keeps hCaptcha's
  // popup-mode challenge working if its iframe escalates.
  {
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin-allow-popups",
  },
  // COEP intentionally omitted — `require-corp` breaks hCaptcha iframes
  // and any external image without a matching CORP header. Trade ~5
  // header-checker points for not breaking the app.
  { key: "Content-Security-Policy", value: CSP },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Hide the floating Next.js dev toolbar — it's English-only and clutters the UI.
  devIndicators: false,
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: SECURITY_HEADERS,
      },
    ];
  },
};

export default nextConfig;
