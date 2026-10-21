import { prisma } from "@/lib/db/client";
import { requireUser } from "@/lib/auth/requireUser";
import { redirect } from "next/navigation";
import { startOfDay } from "@/lib/time";
import { ProgressContent, type ProgressStats } from "./ProgressContent";

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const user = await requireUser();
  if (!user) redirect("/auth/login?next=/progress");
  let stats: ProgressStats | null = null;
  try {
    const now = new Date();
    // Reviews and never-studied cards are counted separately: the review
    // page serves every due review but only the daily new-card quota, so a
    // backlog of imported cards must not read as "3,000 still due".
    const [conversationCount, vocabCount, dueReviews, dueNew, recentReviews] = await Promise.all([
      prisma.conversation.count({ where: { userId: user.id } }),
      prisma.vocabCard.count({ where: { userId: user.id } }),
      prisma.vocabCard.count({
        where: {
          userId: user.id,
          nextReviewAt: { lte: now },
          reviewLogs: { some: { wasShortcut: false } },
        },
      }),
      prisma.vocabCard.count({
        where: {
          userId: user.id,
          nextReviewAt: { lte: now },
          reviewLogs: { none: { wasShortcut: false } },
        },
      }),
      prisma.reviewLog.count({
        where: {
          reviewedAt: { gte: startOfDay() },
          wasShortcut: false,
          card: { userId: user.id },
        },
      }),
    ]);
    stats = {
      conversationCount,
      vocabCount,
      dueReviews,
      dueNew,
      recentReviews,
    };
  } catch {
    stats = null;
  }

  return <ProgressContent stats={stats} />;
}
