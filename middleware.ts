import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SECURITY_HEADERS } from "@/lib/security/headers";

/** Stamp the standard security headers onto a redirect response that
 *  short-circuits routing (next.config's headers() never reaches these). */
function withSecurityHeaders(res: NextResponse): NextResponse {
  for (const { key, value } of SECURITY_HEADERS) res.headers.set(key, value);
  return res;
}

/**
 * Auth gate + session refresh + www canonicalisation. Runs before every
 * request that isn't a static asset.
 *
 *   1. Redirect www.* → apex so the redirect response carries security
 *      headers (a bare edge redirect would not).
 *   2. Refresh Supabase auth cookies so the session stays alive on long visits.
 *   3. Bounce un-authenticated users to /auth/login (except for /auth/* itself).
 *   4. Bounce already-authenticated users away from /auth/login back to the app.
 *
 * API routes are gated too: if the cookie isn't valid the route handler would
 * still run, but `getOrCreateUser()` returns the singleton so single-user phase
 * stays simple. We block at the edge to keep direct curl access closed.
 */
export async function middleware(req: NextRequest) {
  // Canonicalise www → apex at the app level. Only fires if www.* actually
  // reaches the app (i.e. www is assigned to this Vercel project rather than
  // configured as a Vercel domain-level "Redirect to example.com"). Doing
  // it here lets the 308 carry our security headers, which a Vercel edge
  // redirect can't.
  const host = req.headers.get("host") ?? "";
  if (host.startsWith("www.")) {
    const target = req.nextUrl.clone();
    target.host = host.slice(4);
    return withSecurityHeaders(NextResponse.redirect(target, 308));
  }

  let response = NextResponse.next({ request: req });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            req.cookies.set(name, value)
          );
          response = NextResponse.next({ request: req });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANT: keep getUser() right after createServerClient — Supabase needs
  // this round-trip to validate (and possibly refresh) the JWT in the cookie.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const url = req.nextUrl;
  const isAuthRoute = url.pathname.startsWith("/auth");
  // The root `/` is public — it renders a marketing landing page for
  // anonymous visitors. The page component itself decides whether to show
  // landing or the signed-in dashboard.
  const isPublicRoot = url.pathname === "/";
  // Impressum + Datenschutzerklärung must stay reachable for everyone —
  // § 5 TMG/DDG demands "ständig verfügbar", and the DSGVO requires a
  // privacy policy be reachable from any context including pre-signup.
  const isLegalRoute =
    url.pathname === "/impressum" || url.pathname === "/datenschutz";

  if (!user && !isAuthRoute && !isPublicRoot && !isLegalRoute) {
    const loginUrl = new URL("/auth/login", req.url);
    // Remember where the user wanted to go so we can bounce back after login.
    loginUrl.searchParams.set("next", url.pathname);
    return withSecurityHeaders(NextResponse.redirect(loginUrl));
  }

  // Authenticated users get bounced away from /auth pages back to the app,
  // EXCEPT /auth/callback (still needs to land code→session) and
  // /auth/update-password (the user gets here via a recovery session right
  // after clicking the password-reset email — bouncing them would force them
  // to re-request a reset link in a loop).
  if (
    user &&
    isAuthRoute &&
    url.pathname !== "/auth/callback" &&
    url.pathname !== "/auth/update-password"
  ) {
    return withSecurityHeaders(NextResponse.redirect(new URL("/", req.url)));
  }

  return response;
}

export const config = {
  // Don't run on Next internals, static assets, the favicon, or the public
  // folder. Everything else (pages + /api) flows through.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
