import { createClient } from "@/lib/supabase/server";
import { HomeDashboard } from "@/components/shared/HomeDashboard";
import { LandingPage } from "@/components/marketing/LandingPage";

export const dynamic = "force-dynamic";

/**
 * Root route. Signed-in users see their learning dashboard; unauthenticated
 * visitors see the public marketing landing page. The marketing page is the
 * only non-/auth route that the middleware lets through without a session.
 */
export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user ? <HomeDashboard /> : <LandingPage />;
}
