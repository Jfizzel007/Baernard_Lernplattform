"use client";

import { useEffect, useState } from "react";
import { Brain, Loader2, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useT } from "@/lib/i18n";
import { CEFR_LEVELS, CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";

interface Mastery {
  total: number;
  active: number;
  byTier: {
    new: number;
    learning: number;
    familiar: number;
    strong: number;
    mastered: number;
  };
  byLevel: Record<string, { total: number; active: number }>;
}

const TIER_COLORS = {
  new: "bg-slate-400",
  learning: "bg-amber-400",
  familiar: "bg-cyan-400",
  strong: "bg-emerald-400",
  mastered: "bg-violet-500",
} as const;

/**
 * "You can recall X words actively" headline + per-CEFR breakdown +
 * 5-segment forgetting-curve bar (new / learning / familiar / strong / mastered).
 *
 * Renders nothing if the user has zero cards (no useful info to show).
 */
export function MasteryStat() {
  const t = useT();
  const [data, setData] = useState<Mastery | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/stats/mastery")
      .then((r) => r.json())
      .then((d) => setData(d as Mastery))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Card className="neon-card">
        <CardContent className="flex items-center gap-3 p-4 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t.mastery.loading}
        </CardContent>
      </Card>
    );
  }

  if (!data || data.total === 0) return null;

  const tierEntries = (
    [
      ["mastered", data.byTier.mastered],
      ["strong", data.byTier.strong],
      ["familiar", data.byTier.familiar],
      ["learning", data.byTier.learning],
      ["new", data.byTier.new],
    ] as const
  ).filter(([, n]) => n > 0);

  return (
    <Card className="neon-card overflow-hidden">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-500/15 text-violet-500">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <div className="text-2xl font-semibold tabular-nums leading-tight">
                {data.active.toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground">
                {t.mastery.activeWordsLabel(data.total)}
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
            <TrendingUp className="h-3 w-3" />
            {Math.round((data.active / Math.max(1, data.total)) * 100)}%
          </span>
        </div>

        {/* 5-segment forgetting-curve bar */}
        <div className="space-y-1.5">
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
            {tierEntries.map(([tier, n]) => (
              <div
                key={tier}
                className={cn("h-full transition-all", TIER_COLORS[tier])}
                style={{ width: `${(n / data.total) * 100}%` }}
                title={`${t.mastery.tier[tier]}: ${n}`}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px]">
            {tierEntries.map(([tier, n]) => (
              <span key={tier} className="inline-flex items-center gap-1 text-muted-foreground">
                <span className={cn("h-2 w-2 rounded-full", TIER_COLORS[tier])} />
                {t.mastery.tier[tier]}: <strong className="text-foreground tabular-nums">{n}</strong>
              </span>
            ))}
          </div>
        </div>

        {/* Per-CEFR-level row, only if user has cards in 2+ levels */}
        {Object.keys(data.byLevel).length >= 2 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {CEFR_LEVELS.filter((lvl) => data.byLevel[lvl]).map((lvl) => {
              const row = data.byLevel[lvl as CefrLevel];
              return (
                <span
                  key={lvl}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium",
                    CEFR_LEVEL_COLORS[lvl as CefrLevel]
                  )}
                  title={t.mastery.levelTooltip(lvl, row.active, row.total)}
                >
                  {lvl} <span className="tabular-nums">{row.active}/{row.total}</span>
                </span>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
