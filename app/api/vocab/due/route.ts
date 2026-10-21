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

  // Reviews and new cards are pulled separately: one shared oldest-first
  // window would let a backlog of overdue new cards (several imported sets,
  // a few weeks off) fill it completely and starve the real reviews.
  //
  // Only "real" reviews count — shortcut ("I already know this") clicks
  // don't make a card a review card. A card skipped via the shortcut still
  // counts as new; FSRS pushed its nextReviewAt out by ~4 days, so it only
  // resurfaces for a real review later.
  const studied = { reviewLogs: { some: { wasShortcut: false } } };
  const unstudied = { reviewLogs: { none: { wasShortcut: false } } };
  // `bonus` also pulls not-yet-due new cards so the user can drain ahead
  // of schedule for trivially known levels.
  const newFilter = bonus > 0
    ? { userId: user.id, ...levelFilter, ...unstudied }
    : { userId: user.id, nextReviewAt: { lte: now }, ...levelFilter, ...unstudied };

  const [reviewCards, cappedNew, newTotal] = await Promise.all([
    prisma.vocabCard.findMany({
      where: { userId: user.id, nextReviewAt: { lte: now }, ...levelFilter, ...studied },
      orderBy: { nextReviewAt: "asc" },
      take: 400,
    }),
    prisma.vocabCard.findMany({
      where: newFilter,
      orderBy: { nextReviewAt: "asc" },
      take: newCardLimit,
    }),
    prisma.vocabCard.count({ where: newFilter }),
  ]);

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
      newSkipped: Math.max(0, newTotal - cappedNew.length),
      dailyLimit: baseLimit,
      bonusActive: bonus,
    },
  });
}
