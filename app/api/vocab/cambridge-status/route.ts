import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { CAMBRIDGE_SETS } from "@/lib/vocab-sets/cambridge";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SET_IDS_BY_LEVEL: Record<string, string[]> = {
  A1: ["cambridge-starters", "cambridge-movers"],
  A2: ["cambridge-flyers"],
};

/**
 * GET /api/vocab/cambridge-status?level=A1
 *
 * Returns whether the official Cambridge YLE wordlists for the given CEFR
 * level have been imported into this user's vocab collection.
 *
 *   { applicable: true,  total: 886, existing: 886, missing: 0 }   // fully imported
 *   { applicable: true,  total: 886, existing: 200, missing: 686 } // partially / not imported
 *   { applicable: false }                                          // level has no YLE list (B1+)
 */
export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const level = (req.nextUrl.searchParams.get("level") ?? "").toUpperCase();
  const setIds = SET_IDS_BY_LEVEL[level];
  if (!setIds) {
    return Response.json({ applicable: false });
  }

  const allWords = Array.from(
    new Set(
      CAMBRIDGE_SETS.filter((s) => setIds.includes(s.id)).flatMap((s) =>
        s.words.map((w) => w.word.toLowerCase())
      )
    )
  );

  const existing = await prisma.vocabCard.count({
    where: {
      userId: user.id,
      word: { in: allWords },
    },
  });

  return Response.json({
    applicable: true,
    total: allWords.length,
    existing,
    missing: Math.max(0, allWords.length - existing),
  });
}
