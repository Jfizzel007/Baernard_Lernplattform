import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_COOKIE_OPTIONS } from "./cookieOptions";

/**
 * Supabase client for Server Components, Route Handlers, and Server Actions.
 * Wires Supabase's cookie I/O to Next's `cookies()` API so auth state stays
 * in sync between Supabase and the Next session.
 *
 * The `try/catch` around `setAll` swallows the inevitable error when this is
 * called from a Server Component (cookies are read-only there) — the
 * middleware refreshes the session, so missing a set here is harmless.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: SUPABASE_COOKIE_OPTIONS,
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            /* Server Component context — middleware will refresh on next request */
          }
        },
      },
    }
  );
}
