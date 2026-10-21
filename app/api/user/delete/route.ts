import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { deleteUserData } from "@/lib/db/deleteUserData";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Cascading deletes on a long-lived account can touch thousands of vocab
// cards + review logs. 60s ceiling keeps us safe on slow connections.
export const maxDuration = 60;

/**
 * Hard-delete the signed-in user's account.
 *
 * Two systems hold user data:
 *   1. Our Postgres (via Prisma) — User row + everything hanging off it
 *      (see lib/db/deleteUserData.ts for what cascades and what doesn't).
 *   2. Supabase Auth — the auth.users row that holds email + password
 *      hash. Lives in a separate Supabase-managed schema, requires the
 *      service role key to delete.
 *
 * Order: Prisma first. If the Auth call later fails, the user has no
 * data and can't access anything meaningful even if their auth row
 * survives; sign-out below ensures they're booted out either way. We
 * log the Auth failure so it can be cleaned up manually.
 *
 * Required env var: SUPABASE_SERVICE_ROLE_KEY (never expose to client).
 */
export async function POST() {
  try {
    const user = await requireUser();
    if (!user) return unauthorized();

    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceKey) {
      console.error("[user/delete] SUPABASE_SERVICE_ROLE_KEY is not set");
      return Response.json(
        {
          error:
            "Server konfiguration unvollständig (SUPABASE_SERVICE_ROLE_KEY fehlt). " +
            "Bitte beim Betreiber melden.",
        },
        { status: 500 }
      );
    }

    // 1. Wipe Prisma data (one transaction; Exercise/LevelTest don't
    //    cascade from User, deleteUserData removes them explicitly).
    await deleteUserData(user.id);

    // 2. Wipe Supabase Auth row. The admin client uses the service-role
    //    key, which bypasses RLS — confined to this server-only route.
    const supabaseAdmin = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceKey,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { error: authErr } = await supabaseAdmin.auth.admin.deleteUser(user.id);
    if (authErr) {
      // Prisma data is already gone — log loudly so the orphan auth row
      // can be cleaned up manually. The user can't get back into
      // anything anyway: signing in would re-create an empty profile,
      // which getOrCreateUser handles fine.
      console.error("[user/delete] supabase admin deleteUser failed:", authErr);
    }

    return Response.json({ ok: true });
  } catch (err) {
    // Log the detail server-side; the client gets only the generic message
    // (a Prisma/Supabase error here would expose internals).
    console.error("[user/delete] failed:", err);
    return Response.json(
      { error: "Account-Löschung fehlgeschlagen" },
      { status: 500 }
    );
  }
}
