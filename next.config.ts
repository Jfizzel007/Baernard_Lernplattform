import type { NextConfig } from "next";
import { SECURITY_HEADERS } from "./lib/security/headers";

// Header definitions live in lib/security/headers.ts. The static set is
// stamped here onto every response (static assets included); the
// Content-Security-Policy is per-request (it carries a script nonce) and is
// set by middleware.ts. See that file for the per-clause rationale.

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Don't advertise the framework in an `X-Powered-By` header.
  poweredByHeader: false,
  // Hide the floating Next.js dev toolbar — it's English-only and clutters the UI.
  devIndicators: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [...SECURITY_HEADERS],
      },
    ];
  },
};

export default nextConfig;
