import type { NextConfig } from "next";
import { SECURITY_HEADERS } from "./lib/security/headers";

// Header definitions live in lib/security/headers.ts so middleware can stamp
// the identical set onto redirect responses (www→apex, auth gate) that
// next.config's headers() never reaches. See that file for the per-clause
// rationale behind the CSP.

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
        headers: [...SECURITY_HEADERS],
      },
    ];
  },
};

export default nextConfig;
