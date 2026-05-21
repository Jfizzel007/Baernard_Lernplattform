"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface DayCell {
  date: string; // YYYY-MM-DD
  count: number;
}

/**
 * GitHub-style contribution calendar for the last 90 days.
 *
 * 7 rows (Mon-Sun) × ~13 columns (weeks). Empty days render as faint
 * cells so the streak's gaps are visible. Color intensity scales with
 * review count; the top bucket (10+) is the brightest.
 *
 * Tooltips show the absolute date + count on hover. Mobile users can
 * tap a cell to see the same tooltip via aria-label.
 */
export function StreakHeatmap() {
  const t = useT();
  const [days, setDays] = useState<DayCell[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/progress/heatmap?days=91")
      .then((r) => r.json())
      .then((d) => setDays((d.days ?? []) as DayCell[]))
      .catch(() => setDays([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Card className="neon-card">
        <CardContent className="flex items-center gap-3 p-6 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t.common.loading}
        </CardContent>
      </Card>
    );
  }

  if (!days || days.length === 0) return null;

  // Bucket cells by intensity. 5 buckets matches GitHub's old palette.
  const BUCKETS = [
    "bg-muted/40",
    "bg-emerald-500/25",
    "bg-emerald-500/45",
    "bg-emerald-500/65",
    "bg-emerald-500/90",
  ] as const;
  const intensity = (count: number): number => {
    if (count === 0) return 0;
    if (count <= 3) return 1;
    if (count <= 8) return 2;
    if (count <= 15) return 3;
    return 4;
  };

  // Align first cell to Monday by prepending blanks for any earlier
  // weekday. JS getDay(): 0=Sunday … 6=Saturday — we want Monday-first.
  const firstDay = new Date(days[0].date);
  const jsDay = firstDay.getDay(); // 0=Sun..6=Sat
  const mondayOffset = jsDay === 0 ? 6 : jsDay - 1; // 0=Mon..6=Sun
  const padded: (DayCell | null)[] = [
    ...Array(mondayOffset).fill(null),
    ...days,
  ];

  // Total reviews + active days for the summary line.
  const totalReviews = days.reduce((s, d) => s + d.count, 0);
  const activeDays = days.filter((d) => d.count > 0).length;

  return (
    <Card className="neon-card">
      <CardHeader>
        <CardTitle className="text-base">{t.heatmap.title}</CardTitle>
        <CardDescription>
          {t.heatmap.subtitle(totalReviews, activeDays, days.length)}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div
            className="grid grid-flow-col grid-rows-7 gap-1"
            style={{ width: "fit-content" }}
            role="img"
            aria-label={t.heatmap.title}
          >
            {padded.map((cell, i) => {
              if (!cell) {
                return <span key={`pad-${i}`} className="h-3 w-3" />;
              }
              const lvl = intensity(cell.count);
              return (
                <span
                  key={cell.date}
                  className={cn(
                    "h-3 w-3 rounded-[2px] transition-colors",
                    BUCKETS[lvl]
                  )}
                  title={t.heatmap.cellTooltip(cell.date, cell.count)}
                  aria-label={t.heatmap.cellTooltip(cell.date, cell.count)}
                />
              );
            })}
          </div>
        </div>
        {/* Legend */}
        <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-muted-foreground">
          <span>{t.heatmap.legendLess}</span>
          {BUCKETS.map((cls, lvl) => (
            <span
              key={lvl}
              className={cn("h-3 w-3 rounded-[2px]", cls)}
            />
          ))}
          <span>{t.heatmap.legendMore}</span>
        </div>
      </CardContent>
    </Card>
  );
}
