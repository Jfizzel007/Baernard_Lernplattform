"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Target, Flame, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import type { StreakSnapshot } from "@/lib/streak";
import { cn } from "@/lib/utils";

interface DueCounts {
  due: number;
  newSkipped: number;
  dailyLimit: number;
}

export function DailyGoal() {
  const t = useT();
  const dailyNewLimit = useUserStore((s) => s.dailyNewLimit);
  const [streak, setStreak] = useState<StreakSnapshot | null>(null);
  const [dueCount, setDueCount] = useState<number | null>(null);
  const [reviewedToday, setReviewedToday] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/streak").then((r) => r.json()),
      fetch(`/api/vocab/due?limit=${dailyNewLimit}`).then((r) => r.json()),
      fetch("/api/stats/daily?days=1").then((r) => r.json()),
    ])
      .then(([s, d, daily]) => {
        setStreak(s as StreakSnapshot);
        setDueCount(((d.cards as unknown[]) ?? []).length);
        const todayBucket = (daily.days as Array<{ reviews: number }> | undefined)?.[0];
        setReviewedToday(todayBucket?.reviews ?? 0);
      })
      .catch(() => {
        setDueCount(0);
        setReviewedToday(0);
      });
  }, [dailyNewLimit]);

  if (dueCount === null || reviewedToday === null) {
    return (
      <div className="rounded-2xl border bg-card/40 p-4">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const goal = dailyNewLimit;
  const done = Math.min(reviewedToday, goal);
  const pct = goal > 0 ? Math.min(100, Math.round((done / goal) * 100)) : 0;
  const reachedGoal = done >= goal;

  return (
    <Card className="neon-card overflow-hidden">
      <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            className={cn(
              "grid h-10 w-10 shrink-0 place-items-center rounded-full",
              reachedGoal ? "bg-emerald-500/15 text-emerald-500" : "bg-primary/15 text-primary"
            )}
          >
            <Target className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">
                {t.dailyGoal.label}: {done}/{goal}
              </span>
              {streak && streak.current > 0 && (
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
                  title={
                    streak.freezesAvailable && streak.freezesAvailable > 0
                      ? t.dailyGoal.freezesTooltip(streak.freezesAvailable)
                      : undefined
                  }
                >
                  <Flame className="h-3 w-3" />
                  {streak.current}
                  {streak.freezesAvailable && streak.freezesAvailable > 0 ? (
                    <span className="opacity-70">
                      {" "}
                      · ❄{streak.freezesAvailable}
                    </span>
                  ) : null}
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  reachedGoal ? "bg-emerald-500" : "bg-primary"
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {reachedGoal
                ? t.dailyGoal.reached
                : dueCount > 0
                  ? t.dailyGoal.dueNow(dueCount)
                  : t.dailyGoal.allDoneNotGoal}
            </p>
          </div>
        </div>
        {dueCount > 0 && (
          <Button asChild size="sm" variant={reachedGoal ? "outline" : "default"}>
            <Link href="/vocabulary/review">{t.dailyGoal.review}</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
