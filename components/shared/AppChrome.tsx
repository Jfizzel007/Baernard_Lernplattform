"use client";

import { usePathname } from "next/navigation";
import { Nav } from "./Nav";
import { DailyGoalsSidebar } from "./DailyGoalsSidebar";
import { OnboardingLazy } from "./OnboardingLazy";
import { ApiKeyBanner } from "./ApiKeyBanner";

/**
 * Switches between the normal app layout (Nav + DailyGoals sidebar + main)
 * and a bare, full-bleed layout for auth-only routes (`/auth/*`). Kept as a
 * Client Component so we can react to client-side navigation without paying
 * for a route-group refactor.
 */
export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const bare = pathname.startsWith("/auth");

  if (bare) {
    return <main className="min-h-screen">{children}</main>;
  }

  // Hide the global "missing keys" banner on the Settings page itself —
  // that's exactly where the user goes to fix it.
  const hideKeyBanner = pathname.startsWith("/settings");

  return (
    <>
      <Nav />
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-[260px_minmax(0,1fr)]">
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
      <OnboardingLazy />
    </>
  );
}
