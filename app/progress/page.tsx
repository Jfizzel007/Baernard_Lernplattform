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
    const [conversationCount, vocabCount, dueCount, recentReviews] = await Promise.all([
      prisma.conversation.count({ where: { userId: user.id } }),
      prisma.vocabCard.count({ where: { userId: user.id } }),
      prisma.vocabCard.count({
        where: { userId: user.id, nextReviewAt: { lte: new Date() } },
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
      dueCount,
      recentReviews,
    };
  } catch {
    stats = null;
  }

  return <ProgressContent stats={stats} />;
}
