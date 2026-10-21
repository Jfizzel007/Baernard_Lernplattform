"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, Lightbulb, Loader2, RefreshCw, Target } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useUserStore, WEAKNESS_CACHE_MS } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

/**
 * "Your top 3 weaknesses" — homepage diagnostic.
 *
 * Surfaces the 3 most-common mistake categories from the user's chat
 * corrections so they don't have to navigate to /progress and click
 * "Analyse". The result is cached client-side for 6h so we don't burn
 * a Claude call on every page load. The user can force-refresh.
 *
 * Renders nothing if the user has no corrections yet (silent for new users).
 */
export function WeaknessTop3() {
  const t = useT();
  const { toast } = useToast();
  const cached = useUserStore((s) => s.weaknessReport);
  const fetchedAt = useUserStore((s) => s.weaknessReportFetchedAt);
  const setWeaknessReport = useUserStore((s) => s.setWeaknessReport);
  const hydrated = useUserStore((s) => s.hydrated);
  const [loading, setLoading] = useState(false);
  const [emptyChecked, setEmptyChecked] = useState(false);

  // Freshness is tracked for the empty ("too few corrections") result too,
  // so `cached === null` alone doesn't mean "never fetched".
  const isStale = Date.now() - fetchedAt > WEAKNESS_CACHE_MS;

  const fetchReport = async (force = false) => {
    if (!force && !isStale) return;
    setLoading(true);
    try {
      const res = await fetch("/api/stats/mistakes");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Analysis failed");
      const report = data.report as typeof cached;
      if (report && report.totalMistakes >= 5 && report.patterns.length > 0) {
        setWeaknessReport(report);
      } else {
        setEmptyChecked(true);
        setWeaknessReport(null);
      }
    } catch (err) {
      toast({
        variant: "error",
        title: t.weaknesses.failed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh on mount when cache is stale.
  useEffect(() => {
    if (!hydrated) return;
    if (!isStale) return;
    void fetchReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  // Hidden if we have no corrections to analyse and we've already verified that.
  if (!cached) {
    if (loading) {
      return (
        <Card className="neon-card">
          <CardContent className="flex items-center gap-3 p-4 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t.weaknesses.analysing}
          </CardContent>
        </Card>
      );
    }
    if (emptyChecked) return null;
    return null;
  }

  const top3 = cached.patterns.slice(0, 3);
  if (top3.length === 0) return null;

  return (
    <Card className="neon-card overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-300">
            <Target className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">{t.weaknesses.title}</h2>
            <p className="text-[11px] text-muted-foreground">
              {t.weaknesses.subtitle(cached.totalMistakes)}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => fetchReport(true)}
          disabled={loading}
          aria-label={t.weaknesses.refresh}
          title={t.weaknesses.refresh}
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
        </Button>
      </CardHeader>
      <CardContent className="space-y-2 pb-4">
        {top3.map((p, i) => (
          <div
            key={`${p.category}-${i}`}
            className={cn(
              "rounded-lg border bg-card/40 p-3 transition-colors",
              i === 0 && "border-amber-500/40 bg-amber-500/5"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{p.category}</span>
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                    {p.count}×
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>
                {p.fix && (
                  <p className="mt-1.5 inline-flex items-start gap-1 text-[11px] text-emerald-700 dark:text-emerald-300">
                    <Lightbulb className="mt-0.5 h-3 w-3 shrink-0" />
                    {p.fix}
                  </p>
                )}
                {p.examples?.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {p.examples.slice(0, 3).map((ex, ei) => (
                      <code
                        key={ei}
                        className="rounded bg-muted/60 px-1.5 py-0.5 text-[10px] text-muted-foreground"
                      >
                        {ex}
                      </code>
                    ))}
                  </div>
                )}
              </div>
              {i === 0 && (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              )}
            </div>
          </div>
        ))}
        <Button asChild variant="outline" size="sm" className="w-full">
          <Link href="/progress">
            <Target className="h-3.5 w-3.5" />
            {t.weaknesses.fullAnalysis}
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
