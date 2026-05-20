import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { previewIntervals, deserializeCard } from "@/lib/srs/scheduler";
import { DAILY_NEW_CARD_LIMIT } from "@/lib/srs/dailyLimit";
import { CEFR_LEVELS } from "@/lib/cefr";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const now = new Date();

  // Optional `limit`: user-configurable daily cap (set in Settings).
  // Optional `bonus`: in-session "give me N more" button.
  // Optional `levels`: comma-separated CEFR subset (e.g. "A1,A2"). When
  // present, restricts both review-due and new-card pulls to only those
  // levels. Lets the user focus a session on a single tier.
  // The user's preference takes precedence over the server default; bonus stacks on top.
  const url = new URL(req.url);
  const limitParam = parseInt(url.searchParams.get("limit") ?? "", 10);
  const baseLimit =
    Number.isFinite(limitParam) && limitParam >= 1
      ? Math.min(200, Math.max(1, limitParam))
      : DAILY_NEW_CARD_LIMIT;
  const bonus = Math.max(0, Math.min(200, parseInt(url.searchParams.get("bonus") ?? "0", 10) || 0));
  const newCardLimit = baseLimit + bonus;

  const levelsRaw = url.searchParams.get("levels") ?? "";
  const levelsSet = new Set(CEFR_LEVELS as readonly string[]);
  const requestedLevels = levelsRaw
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => levelsSet.has(s));
  const levelFilter =
    requestedLevels.length > 0 ? { cefrLevel: { in: requestedLevels } } : {};

  // Pull cards. We also include not-yet-due new cards if `bonus` was requested,
  // so the user can drain ahead of schedule for trivially known levels.
  const dueFilter = bonus > 0
    ? { userId: user.id, ...levelFilter }
    : { userId: user.id, nextReviewAt: { lte: now }, ...levelFilter };

  const allCards = await prisma.vocabCard.findMany({
    where: dueFilter,
    orderBy: { nextReviewAt: "asc" },
    take: 400,
    include: {
      // Only count "real" reviews — shortcut ("I already know this") clicks
      // should not consume the daily new-card budget. If they did, a user who
      // skips 30 cards as "known" would never get the full 15 fresh ones.
      _count: { select: { reviewLogs: { where: { wasShortcut: false } } } },
    },
  });

  // Reviews: only those that are actually due now (and had a real review).
  const reviewCards = allCards.filter(
    (c) => c._count.reviewLogs > 0 && c.nextReviewAt.getTime() <= now.getTime()
  );
  // A card is "new" if it has never been studied for real. Cards skipped via
  // the shortcut still count as new — FSRS pushed their nextReviewAt out by
  // ~4 days, so they only resurface for a real review later.
  const newCards = allCards.filter((c) => c._count.reviewLogs === 0);
  const cappedNew = newCards.slice(0, newCardLimit);

  const cards = [...reviewCards, ...cappedNew]
    .sort((a, b) => a.nextReviewAt.getTime() - b.nextReviewAt.getTime())
    .map((c) => {
      // Compute the per-rating interval preview so the UI can show
      // "next review in N days" on each rating button.
      let intervals: ReturnType<typeof previewIntervals> | null = null;
      try {
        intervals = previewIntervals(deserializeCard(c.fsrsState), now);
      } catch {
        intervals = null;
      }
      return {
        id: c.id,
        word: c.word,
        translation: c.translation,
        definition: c.definition,
        exampleSentence: c.exampleSentence,
        cefrLevel: c.cefrLevel,
        nextReviewAt: c.nextReviewAt.toISOString(),
        intervals,
      };
    });

  return Response.json({
    cards,
    counts: {
      due: cards.length,
      newSkipped: Math.max(0, newCards.length - cappedNew.length),
      dailyLimit: baseLimit,
      bonusActive: bonus,
    },
  });
}
