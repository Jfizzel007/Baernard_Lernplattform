import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth/redirectGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_TYPES: readonly EmailOtpType[] = [
  "invite",
  "signup",
  "recovery",
  "magiclink",
  "email_change",
  "email",
];

/**
 * Landing route for token-hash email links — the server-side counterpart to
 * /auth/callback (which handles PKCE `code` links from browser-initiated
 * flows).
 *
 * Invitations need this: an invite is created from the Supabase dashboard,
 * so no browser holds a PKCE verifier and a `code` link can't work. The
 * Supabase "Invite user" email template must point here:
 *
 *   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/auth/update-password
 *
 * verifyOtp() turns the hash into a session cookie; the invited user then
 * sets their password on /auth/update-password.
 */
export async function GET(req: Request) {
  const { searchParams, origin } = new URL(req.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = safeNext(searchParams.get("next"));

  if (tokenHash && type && (ALLOWED_TYPES as readonly string[]).includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      type: type as EmailOtpType,
      token_hash: tokenHash,
    });
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/auth/login?error=link_invalid`);
}
