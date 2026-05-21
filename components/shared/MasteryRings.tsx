"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useT } from "@/lib/i18n";
import { CEFR_LEVELS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";

/**
 * A compact row of CEFR-level donuts that lives in the dashboard hero.
 *
 * Reuses the existing /api/stats/mastery endpoint that powers
 * <MasteryStat>; we just shape the byLevel slice into a donut for
 * each level that has cards. Skipped levels render as a muted ghost
 * so the user still sees the full A1-C2 ladder.
 *
 * Each donut: outer ring fills clockwise proportional to "active /
 * total" cards on that level. A small percentage label sits in the
 * centre, with the level code below.
 */

interface MasteryByLevel {
  total: number;
  active: number;
  byLevel: Record<string, { total: number; active: number }>;
}

const LEVEL_COLOR_VAR: Record<CefrLevel, string> = {
  // Hand-picked Tailwind palette tokens for each CEFR step.
  A1: "text-emerald-500",
  A2: "text-cyan-500",
  B1: "text-sky-500",
  B2: "text-violet-500",
  C1: "text-amber-500",
  C2: "text-rose-500",
};

export function MasteryRings() {
  const t = useT();
  const [data, setData] = useState<MasteryByLevel | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/stats/mastery")
      .then((r) => r.json())
      .then((d) => setData(d as MasteryByLevel))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        {t.mastery.loading}
      </div>
    );
  }
  if (!data || data.total === 0) return null;

  // Only render levels where the user has at least one card; everything
  // else would be a 0/0 ghost that just clutters the row.
  const presentLevels = CEFR_LEVELS.filter(
    (lvl) => (data.byLevel[lvl]?.total ?? 0) > 0
  );
  if (presentLevels.length === 0) return null;

  return (
    <div className="flex flex-wrap items-end gap-3">
      {presentLevels.map((lvl) => {
        const row = data.byLevel[lvl];
        const pct = Math.round((row.active / Math.max(1, row.total)) * 100);
        return (
          <div
            key={lvl}
            className={cn(
              "flex flex-col items-center gap-1",
              LEVEL_COLOR_VAR[lvl]
            )}
            title={t.mastery.levelTooltip(lvl, row.active, row.total)}
          >
            <Donut percent={pct} />
            <span className="text-[10px] font-semibold tracking-wide">
              {lvl}
            </span>
            <span className="text-[10px] tabular-nums text-muted-foreground">
              {row.active}/{row.total}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * SVG donut. The visible ring uses `currentColor`, so the parent's
 * text-{colour} class drives both the percentage label and the ring,
 * keeping the levels colour-coded without prop drilling.
 */
function Donut({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <svg viewBox="0 0 36 36" className="h-10 w-10" aria-hidden>
      {/* Track */}
      <circle
        cx="18"
        cy="18"
        r="15.9"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="3"
      />
      {/* Filled arc */}
      <circle
        cx="18"
        cy="18"
        r="15.9"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={`${clamped} 100`}
        transform="rotate(-90 18 18)"
      />
      <text
        x="18"
        y="20"
        textAnchor="middle"
        className="fill-current text-[9px] font-semibold"
      >
        {clamped}%
      </text>
    </svg>
  );
}
