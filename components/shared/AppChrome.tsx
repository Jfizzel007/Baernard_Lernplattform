"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useUserStore } from "@/lib/store";
import { Nav } from "./Nav";
import { DailyGoalsSidebar } from "./DailyGoalsSidebar";
import { OnboardingLazy } from "./OnboardingLazy";
import { ApiKeyBanner } from "./ApiKeyBanner";
import { Footer } from "./Footer";
import { PWAInstallPrompt } from "./PWAInstallPrompt";

/**
 * Switches between the normal app layout (Nav + DailyGoals sidebar + main)
 * and a bare, full-bleed layout for auth-only routes (`/auth/*`). Kept as a
 * Client Component so we can react to client-side navigation without paying
 * for a route-group refactor.
 */
interface Props {
  children: React.ReactNode;
  /** From the root layout — true when an authenticated session is present. */
  signedIn: boolean;
  /** Supabase user id of that session (null when signed out). */
  userId: string | null;
}

export function AppChrome({ children, signedIn, userId }: Props) {
  const pathname = usePathname();
  const hydrated = useUserStore((s) => s.hydrated);
  const bindOwner = useUserStore((s) => s.bindOwner);

  // Tie the persisted learning state to the signed-in account, so another
  // account on this browser never sees the previous user's goals/progress.
  useEffect(() => {
    if (hydrated && userId) bindOwner(userId);
  }, [hydrated, userId, bindOwner]);
  // Bare layout (no Nav, no DailyGoals sidebar):
  //   - /auth/* (login, signup, reset, callback, update-password)
  //   - "/" when the visitor isn't signed in (landing page brings its own
  //     top bar + footer; we don't want the dashboard Nav layered on top).
  //   - /impressum + /datenschutz when not signed in (anonymous visitors
  //     shouldn't see the signed-in app's Nav links + Tagesziele sidebar
  //     — those routes are gated and would just bounce them to login).
  const isLegalPath =
    pathname === "/impressum" || pathname === "/datenschutz";
  const bare =
    pathname.startsWith("/auth") ||
    (pathname === "/" && !signedIn) ||
    (isLegalPath && !signedIn);

  // The marketing LandingPage ships its own footer that matches its
  // gradient styling — skip the global one to avoid a double footer.
  const skipGlobalFooter = pathname === "/" && !signedIn;

  if (bare) {
    return (
      <div className="flex min-h-screen flex-col">
        <main className="flex-1">{children}</main>
        {!skipGlobalFooter && <Footer />}
        <PWAInstallPrompt />
      </div>
    );
  }

  // Hide the global "missing keys" banner on the Settings page itself —
  // that's exactly where the user goes to fix it.
  const hideKeyBanner = pathname.startsWith("/settings");

  return (
    <div className="flex min-h-screen flex-col">
      <Nav />
      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <DailyGoalsSidebar />
        </aside>
        <main className="min-w-0">
          {!hideKeyBanner && (
            <ApiKeyBanner needs={["anthropic", "openai"]} className="mb-4" />
          )}
          {children}
        </main>
      </div>
      <Footer />
      <PWAInstallPrompt />
      <OnboardingLazy />
    </div>
  );
}
