import { createClient } from "@/lib/supabase/server";
import { getOrCreateUser } from "@/lib/db/client";

/**
 * Server-side auth gate for API route handlers.
 *
 * Middleware redirects unauthenticated browser navigations to /auth/login, but
 * a redirect doesn't help an API caller — `curl` ignores it and the route still
 * runs. Every route that touches the DB or hits Anthropic/OpenAI on the user's
 * dime must validate the Supabase session explicitly before doing anything.
 *
 * Returns the local DB user (the singleton "me" in Phase 1) when the request
 * is authenticated, or `null` when it isn't. Callers should immediately
 * `return unauthorized()` on null.
 *
 * Phase 2 (multi-user / BYOK): swap the body of `getOrCreateUser()` to look up
 * by `supaUser.id` instead of the singleton, and per-user API keys flow from
 * the returned record.
 */
export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user: supaUser },
  } = await supabase.auth.getUser();
  if (!supaUser) return null;
  return getOrCreateUser(supaUser.id, supaUser.email);
}

/** Standard 401 response shape used by every gated API route. */
export function unauthorized() {
  return Response.json({ error: "unauthorized" }, { status: 401 });
}
