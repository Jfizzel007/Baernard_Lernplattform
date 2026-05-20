import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Auth gate + session refresh. Runs before every request that isn't a static
 * asset. Three responsibilities:
 *
 *   1. Refresh Supabase auth cookies so the session stays alive on long visits.
 *   2. Bounce un-authenticated users to /auth/login (except for /auth/* itself).
 *   3. Bounce already-authenticated users away from /auth/login back to the app.
 *
 * API routes are gated too: if the cookie isn't valid the route handler would
 * still run, but `getOrCreateUser()` returns the singleton so single-user phase
 * stays simple. We block at the edge to keep direct curl access closed.
 */
export async function middleware(req: NextRequest) {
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
    return NextResponse.redirect(loginUrl);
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
    return NextResponse.redirect(new URL("/", req.url));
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
