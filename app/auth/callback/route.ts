import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * OAuth / magic-link landing page. The user clicks the email link → Supabase
 * sends them here with a `code` query param → we trade it for a session cookie.
 * The `next` param remembers where the user was trying to go originally.
 */
export async function GET(req: Request) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Successful login — drop them where they wanted to go.
      return NextResponse.redirect(`${origin}${safeRedirect(next)}`);
    }
  }

  return NextResponse.redirect(`${origin}/auth/login?error=link_invalid`);
}

/** Only allow same-origin redirects, otherwise this is an open-redirect. */
function safeRedirect(target: string): string {
  if (!target.startsWith("/") || target.startsWith("//")) return "/";
  return target;
}
