import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Presence/freshness check for the user's API keys. Never returns the raw
 * key — only a boolean and the timestamp it was last saved. The Settings UI
 * polls this to render the "Anthropic-Key aktiv" / "Kein Key" indicator.
 */
export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorized();

  const row = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      anthropicKey: true,
      openaiKey: true,
      keysUpdatedAt: true,
    },
  });

  return Response.json({
    anthropic: !!row?.anthropicKey,
    openai: !!row?.openaiKey,
    keysUpdatedAt: row?.keysUpdatedAt?.toISOString() ?? null,
  });
}
