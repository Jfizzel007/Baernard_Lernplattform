import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { SECURITY_HEADERS, buildCsp, createNonce } from "@/lib/security/headers";
import { SUPABASE_COOKIE_OPTIONS } from "@/lib/supabase/cookieOptions";

/**
 * Routes reachable without a session:
 *   - `/` renders the marketing landing page for anonymous visitors (the
 *     page itself decides between landing and dashboard);
 *   - Impressum + Datenschutz must be "ständig verfügbar" (§ 5 DDG, DSGVO);
 *   - the PWA manifest is fetched by the browser WITHOUT cookies, so gating
 *     it served the login page instead and broke "install as app".
 */
const PUBLIC_PATHS = new Set(["/", "/impressum", "/datenschutz", "/manifest.webmanifest"]);

/** Stamp the standard security headers + this request's CSP onto a redirect
 *  response that short-circuits routing (next.config's headers() never
 *  reaches these). */
function withSecurityHeaders(res: NextResponse, csp: string): NextResponse {
  for (const { key, value } of SECURITY_HEADERS) res.headers.set(key, value);
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

/**
 * Auth gate + session refresh + www canonicalisation + CSP nonce. Runs
 * before every request that isn't a static asset.
 *
 *   1. Redirect www.* → apex so the redirect response carries security
 *      headers (a bare edge redirect would not).
 *   2. Mint a per-request script nonce. It travels to Next via the request
 *      headers (Next reads the nonce out of the forwarded CSP and tags its
 *      own <script> tags; app/layout.tsx reads `x-nonce` for the theme
 *      script) and to the browser via the response CSP.
 *   3. Refresh Supabase auth cookies so the session stays alive on long visits.
 *   4. Bounce un-authenticated users to /auth/login (except for /auth/* itself).
 *   5. Bounce already-authenticated users away from /auth/login back to the app.
 *
 * API routes are gated here AND in every handler via requireUser() — the
 * redirect alone doesn't stop a curl caller.
 */
export async function middleware(req: NextRequest) {
  const nonce = createNonce();
  const csp = buildCsp(nonce);

  // Canonicalise www → apex at the app level. Only fires if www.* actually
  // reaches the app (i.e. www is assigned to this Vercel project rather than
  // configured as a Vercel domain-level "Redirect to example.com"). Doing
  // it here lets the 308 carry our security headers, which a Vercel edge
  // redirect can't.
  const host = req.headers.get("host") ?? "";
  if (host.startsWith("www.")) {
    const target = req.nextUrl.clone();
    target.host = host.slice(4);
    return withSecurityHeaders(NextResponse.redirect(target, 308), csp);
  }

  // Rebuilt after Supabase rewrites cookies so the forwarded request carries
  // both the fresh session cookie and the nonce.
  const forward = () => {
    const headers = new Headers(req.headers);
    headers.set("x-nonce", nonce);
    headers.set("content-security-policy", csp);
    return NextResponse.next({ request: { headers } });
  };

  let response = forward();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: SUPABASE_COOKIE_OPTIONS,
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            req.cookies.set(name, value)
          );
          response = forward();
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

  if (!user && !isAuthRoute && !PUBLIC_PATHS.has(url.pathname)) {
    const loginUrl = new URL("/auth/login", req.url);
    // Remember where the user wanted to go so we can bounce back after login.
    loginUrl.searchParams.set("next", url.pathname);
    return withSecurityHeaders(NextResponse.redirect(loginUrl), csp);
  }

  // Authenticated users get bounced away from /auth pages back to the app,
  // EXCEPT the routes that turn an email link into a session
  // (/auth/callback, /auth/confirm) and /auth/update-password (the user gets
  // here via a recovery or invite session — bouncing them would force them
  // to re-request the link in a loop).
  if (
    user &&
    isAuthRoute &&
    url.pathname !== "/auth/callback" &&
    url.pathname !== "/auth/confirm" &&
    url.pathname !== "/auth/update-password"
  ) {
    return withSecurityHeaders(NextResponse.redirect(new URL("/", req.url)), csp);
  }

  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // Don't run on Next internals, static assets, the favicon, or the public
  // folder. Everything else (pages + /api) flows through.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
