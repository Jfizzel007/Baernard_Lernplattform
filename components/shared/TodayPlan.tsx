"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Ear,
  Glasses,
  GraduationCap,
  Headphones,
  Languages,
  Library,
  ListChecks,
  Loader2,
  Mic,
  PenLine,
  Shuffle,
  Sparkles,
  Target,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import {
  DAILY_GOAL_KINDS,
  type DailyGoalKind,
  useUserStore,
} from "@/lib/store";
import { cn } from "@/lib/utils";

interface PlanStep {
  id: string;
  /** Which daily-goal counter this step contributes to. */
  kind: DailyGoalKind;
  title: string;
  desc: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Whether this step is already done (target reached for the day). */
  done: boolean;
  /** Whether this step is the user's biggest weakness — show a flame icon. */
  weakness?: boolean;
  /** Estimated minutes to complete. */
  estMin: number;
}

const KIND_ICONS: Record<DailyGoalKind, React.ComponentType<{ className?: string }>> = {
  vocab: BookOpen,
  cloze: ClipboardList,
  reading: Glasses,
  listening: Headphones,
  writing: PenLine,
  pronunciation: Mic,
  audioDrill: Ear,
  grammar: Library,
  verbs: ListChecks,
};

const KIND_HREFS: Record<DailyGoalKind, string> = {
  vocab: "/vocabulary/review",
  cloze: "/lessons",
  reading: "/lessons",
  listening: "/lessons",
  writing: "/lessons",
  pronunciation: "/lessons",
  audioDrill: "/lessons",
  grammar: "/lessons",
  verbs: "/lessons",
};

const KIND_EST_MIN_PER_UNIT: Record<DailyGoalKind, number> = {
  vocab: 0.4,         // ~25s per card
  cloze: 1.5,         // ~1.5min per cloze sentence
  reading: 8,         // ~8min per reading passage
  listening: 6,       // ~6min per listening exercise
  writing: 12,        // ~12min per writing piece
  pronunciation: 1,   // ~1min per pronunciation attempt
  audioDrill: 0.5,
  grammar: 1.5,
  verbs: 0.5,
};

/**
 * "Today's plan" — auto-generates a 10–20-minute daily curriculum based on
 * the user's active goals + remaining progress + (optionally) their top
 * weakness category from the cached mistake-pattern report.
 *
 * Sequence is chosen for cognitive variety (input → output → drill mix),
 * not just by alphabetic order. The user can dismiss the plan or click
 * any step to jump straight in.
 */
export function TodayPlan() {
  const t = useT();
  const hydrated = useUserStore((s) => s.hydrated);
  const dailyNewLimit = useUserStore((s) => s.dailyNewLimit);
  const goalTargets = useUserStore((s) => s.goalTargets);
  const goalProgress = useUserStore((s) => s.goalProgress);
  const weaknessReport = useUserStore((s) => s.weaknessReport);
  const [collapsed, setCollapsed] = useState(false);

  const steps = useMemo<PlanStep[]>(() => {
    if (!hydrated) return [];

    // Build steps for every active (target>0) goal that isn't done yet.
    const out: PlanStep[] = [];
    for (const kind of DAILY_GOAL_KINDS) {
      const target = kind === "vocab" ? dailyNewLimit : goalTargets[kind];
      if (target <= 0) continue;
      const done = (goalProgress[kind] ?? 0) >= target;
      const remaining = Math.max(0, target - (goalProgress[kind] ?? 0));
      const estMin = Math.max(1, Math.round(remaining * KIND_EST_MIN_PER_UNIT[kind]));
      out.push({
        id: kind,
        kind,
        title: t.todayPlan.kindTitle[kind],
        desc: done
          ? t.todayPlan.kindDoneDesc(target)
          : t.todayPlan.kindRemainingDesc(remaining, target),
        href: KIND_HREFS[kind],
        icon: KIND_ICONS[kind],
        done,
        estMin: done ? 0 : estMin,
      });
    }

    // Reorder so undone items come first, weakness-aligned ones boosted to top.
    const weaknessHints = (weaknessReport?.patterns ?? [])
      .slice(0, 2)
      .map((p) => p.category.toLowerCase());

    const isWeaknessAligned = (s: PlanStep): boolean => {
      // Verbs / grammar / collocations correlate with most mistake categories.
      if (weaknessHints.length === 0) return false;
      if (s.kind === "grammar" || s.kind === "verbs") return true;
      return weaknessHints.some((w) =>
        s.kind === "vocab" ? w.includes("wortwahl") || w.includes("vocab") : false
      );
    };

    out.sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      const wa = isWeaknessAligned(a) ? 1 : 0;
      const wb = isWeaknessAligned(b) ? 1 : 0;
      if (wa !== wb) return wb - wa;
      // Otherwise: cognitively varied default order.
      const order: DailyGoalKind[] = [
        "vocab",
        "cloze",
        "verbs",
        "grammar",
        "listening",
        "audioDrill",
        "reading",
        "writing",
        "pronunciation",
      ];
      return order.indexOf(a.kind) - order.indexOf(b.kind);
    });

    // Mark up to 2 weakness-aligned items.
    let weaknessTagged = 0;
    return out.map((s) => {
      if (!s.done && isWeaknessAligned(s) && weaknessTagged < 2) {
        weaknessTagged++;
        return { ...s, weakness: true };
      }
      return s;
    });
  }, [
    hydrated,
    dailyNewLimit,
    goalTargets,
    goalProgress,
    weaknessReport,
    t.todayPlan,
  ]);

  if (!hydrated) {
    return (
      <Card className="neon-card">
        <CardContent className="flex items-center gap-3 p-4 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  if (steps.length === 0) {
    return (
      <Card className="neon-card">
        <CardContent className="p-4 text-sm text-muted-foreground">
          {t.todayPlan.noActiveGoals}
        </CardContent>
      </Card>
    );
  }

  const remaining = steps.filter((s) => !s.done);
  const totalMin = remaining.reduce((sum, s) => sum + s.estMin, 0);
  const allDone = remaining.length === 0;

  return (
    <Card
      className={cn(
        "neon-card overflow-hidden",
        allDone && "border-emerald-500/40"
      )}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "grid h-9 w-9 place-items-center rounded-md text-white",
                allDone ? "bg-emerald-500" : "brand-gradient-bg"
              )}
            >
              {allDone ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
            </div>
            <div>
              <CardTitle className="text-base">
                {allDone ? t.todayPlan.titleDone : t.todayPlan.title}
              </CardTitle>
              <CardDescription>
                {allDone
                  ? t.todayPlan.subtitleDone
                  : t.todayPlan.subtitle(totalMin, remaining.length)}
              </CardDescription>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed((v) => !v)}
            className="h-7 text-[11px]"
          >
            {collapsed ? t.todayPlan.expand : t.todayPlan.collapse}
          </Button>
        </div>
      </CardHeader>
      {!collapsed && (
        <CardContent className="space-y-2 pb-4">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <Link
                key={step.id}
                href={step.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg border p-2.5 transition-colors",
                  step.done
                    ? "border-emerald-500/30 bg-emerald-500/5 opacity-70"
                    : "border-input hover:border-primary/40 hover:bg-accent/30"
                )}
              >
                <div
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-md",
                    step.done
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {step.done ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{step.title}</span>
                    {step.weakness && !step.done && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300"
                        title={t.todayPlan.weaknessTag}
                      >
                        <Target className="h-2.5 w-2.5" />
                        {t.todayPlan.weaknessTagShort}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{step.desc}</p>
                </div>
                {!step.done && (
                  <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
                    ~{step.estMin}m
                  </span>
                )}
              </Link>
            );
          })}
        </CardContent>
      )}
    </Card>
  );
}
