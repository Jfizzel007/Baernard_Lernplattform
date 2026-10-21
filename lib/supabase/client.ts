"use client";

import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_COOKIE_OPTIONS } from "./cookieOptions";

/**
 * Supabase client for the browser. Used in Client Components for the login
 * page and any client-side auth state listening. Reads its config from
 * NEXT_PUBLIC_* env vars (safe to ship to the browser).
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookieOptions: SUPABASE_COOKIE_OPTIONS }
  );
}
