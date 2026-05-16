"use client";

import dynamic from "next/dynamic";

// Onboarding is shown only once per user. Lazy-load it so it isn't part of
// the initial JS bundle for every page.
const Onboarding = dynamic(
  () => import("./Onboarding").then((m) => m.Onboarding),
  { ssr: false }
);

export function OnboardingLazy() {
  return <Onboarding />;
}
