"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, BookOpen, Sparkles, Calendar, Flame } from "lucide-react";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import type { StreakSnapshot } from "@/lib/streak";
import { StreakHeatmap } from "@/components/shared/StreakHeatmap";

// recharts is ~200 KB — lazy-load so the rest of /progress paints immediately.
const ActivityChart = dynamic(
  () => import("@/components/shared/ActivityChart").then((m) => m.ActivityChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-[20rem] animate-pulse rounded-xl border bg-muted/30" />
    ),
  }
);

const MistakePatterns = dynamic(
  () => import("@/components/shared/MistakePatterns").then((m) => m.MistakePatterns),
  { ssr: false }
);

export interface ProgressStats {
  conversationCount: number;
  vocabCount: number;
  /** Studied cards whose review is due now. */
  dueReviews: number;
  /** Never-studied cards already past their scheduled date (import backlog). */
  dueNew: number;
  recentReviews: number;
}

export function ProgressContent({ stats }: { stats: ProgressStats | null }) {
  const t = useT();
  const cefrLevel = useUserStore((s) => s.cefrLevel);
  const dailyNewLimit = useUserStore((s) => s.dailyNewLimit);
  const [streak, setStreak] = useState<StreakSnapshot | null>(null);

  useEffect(() => {
    fetch("/api/streak")
      .then((r) => r.json())
      .then(setStreak)
      .catch(() => setStreak(null));
  }, []);

  if (!stats) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">{t.progress.title}</h1>
        <Card className="neon-card">
          <div className="p-6 text-sm text-muted-foreground">
            {t.progress.dbNotInitialized}
          </div>
        </Card>
      </div>
    );
  }

  // What the review page will actually serve today: every due review plus
  // at most the daily quota of new cards.
  const dueToday = stats.dueReviews + Math.min(stats.dueNew, dailyNewLimit);

  const tiles = [
    {
      icon: Flame,
      label: t.streak.label,
      value: streak ? streak.current : "—",
      hint: streak
        ? streak.current > 0
          ? streak.reviewedToday
            ? t.streak.keepItUp
            : t.streak.todayMissing
          : t.streak.startToday
        : "…",
    },
    {
      icon: MessageSquare,
      label: t.progress.conversations,
      value: stats.conversationCount,
      hint: t.progress.conversationsHint,
    },
    {
      icon: BookOpen,
      label: t.progress.vocabCards,
      value: stats.vocabCount,
      hint: t.progress.vocabCardsHint,
    },
    {
      icon: Calendar,
      label: t.progress.reviewsToday,
      value: stats.recentReviews,
      hint:
        dueToday > 0
          ? t.progress.reviewsTodayDue(dueToday)
          : t.progress.reviewsTodayDone,
    },
    {
      icon: Sparkles,
      label: t.progress.currentLevel,
      value: cefrLevel,
      hint: t.progress.currentLevelHint,
    },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t.progress.title}</h1>
        <p className="text-sm text-muted-foreground">{t.progress.subtitle}</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {tiles.map((tile) => (
          <Card key={tile.label} className="neon-card">
            <CardHeader>
              <tile.icon className="h-5 w-5 text-primary" />
              <CardTitle className="mt-2 text-3xl font-semibold">{tile.value}</CardTitle>
              <CardDescription>
                {tile.label} · {tile.hint}
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
      <StreakHeatmap />
      <ActivityChart />
      <MistakePatterns />
    </div>
  );
}
