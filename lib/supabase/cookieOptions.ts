import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * Shared cookie options for every Supabase client (browser, server,
 * middleware). @supabase/ssr defaults to SameSite=Lax but no `Secure` flag;
 * the session cookie must never travel over plain http. Localhost counts as
 * a secure context in modern browsers, but dev servers stay flag-free so
 * other machines on the LAN can still log in.
 */
export const SUPABASE_COOKIE_OPTIONS: CookieOptionsWithName = {
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};
