import { prisma } from "@/lib/db/client";
import { requireUser } from "@/lib/auth/requireUser";
import { redirect } from "next/navigation";
import { ProgressContent, type ProgressStats } from "./ProgressContent";

export const dynamic = "force-dynamic";

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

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
          reviewedAt: { gte: startOfToday() },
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
