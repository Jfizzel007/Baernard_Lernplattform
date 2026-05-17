import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { deserializeCard } from "@/lib/srs/scheduler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/stats/mastery
 *
 * Returns a breakdown of the user's vocabulary collection by mastery
 * tier and CEFR level. Mastery is read straight off each card's
 * FSRS-stability value (days until retention drops to 90%):
 *
 *   new        — never reviewed
 *   learning   — stability < 7 days   (still seeing it weekly)
 *   familiar   — stability 7–21 days  (a few weeks gap is fine)
 *   strong     — stability 21–90 days (monthly review keeps it)
 *   mastered   — stability ≥ 90 days  (in long-term memory)
 *
 * The "active vocabulary" headline figure is `familiar + strong + mastered`
 * — words the user can recall reliably for at least a week or more.
 *
 * Response shape:
 *   {
 *     total: number,
 *     active: number,                            // familiar + strong + mastered
 *     byTier: { new, learning, familiar, strong, mastered },
 *     byLevel: { A1: { total, active }, A2: ..., ... }
 *   }
 */
export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorized();
  const cards = await prisma.vocabCard.findMany({
    where: { userId: user.id },
    select: { cefrLevel: true, fsrsState: true },
  });

  const byTier = { new: 0, learning: 0, familiar: 0, strong: 0, mastered: 0 };
  const byLevel: Record<string, { total: number; active: number }> = {};

  for (const c of cards) {
    let stability: number | null = null;
    try {
      const card = deserializeCard(c.fsrsState);
      stability = typeof card.stability === "number" ? card.stability : null;
    } catch {
      stability = null;
    }

    let tier: keyof typeof byTier;
    if (stability === null || stability <= 0) tier = "new";
    else if (stability < 7) tier = "learning";
    else if (stability < 21) tier = "familiar";
    else if (stability < 90) tier = "strong";
    else tier = "mastered";

    byTier[tier]++;

    const lvl = c.cefrLevel || "?";
    if (!byLevel[lvl]) byLevel[lvl] = { total: 0, active: 0 };
    byLevel[lvl].total++;
    if (tier === "familiar" || tier === "strong" || tier === "mastered") {
      byLevel[lvl].active++;
    }
  }

  const active = byTier.familiar + byTier.strong + byTier.mastered;
  return Response.json({
    total: cards.length,
    active,
    byTier,
    byLevel,
  });
}
