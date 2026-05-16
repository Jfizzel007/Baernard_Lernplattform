"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, AlertTriangle, Lightbulb, Sparkles } from "lucide-react";
import { useT } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

interface Pattern {
  category: string;
  count: number;
  description: string;
  examples: string[];
  fix: string;
}

interface Report {
  totalMistakes: number;
  patterns: Pattern[];
  summary: string;
}

export function MistakePatterns() {
  const t = useT();
  const { toast } = useToast();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);

  const analyse = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/stats/mistakes");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Analysis failed");
      setReport(data.report as Report);
    } catch (err) {
      toast({
        variant: "error",
        title: t.mistakes.failed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="neon-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              {t.mistakes.title}
            </CardTitle>
            <CardDescription>{t.mistakes.description}</CardDescription>
          </div>
          <Button onClick={analyse} disabled={loading} size="sm">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {report ? t.mistakes.refresh : t.mistakes.analyse}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {!report ? (
          <p className="text-sm text-muted-foreground">{t.mistakes.notRun}</p>
        ) : report.totalMistakes === 0 ? (
          <p className="text-sm text-muted-foreground">{t.mistakes.empty}</p>
        ) : (
          <div className="space-y-3">
            <p className="text-sm">{report.summary}</p>
            <div className="space-y-2">
              {report.patterns.map((p, i) => (
                <div key={i} className="rounded-md border bg-card/40 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{p.category}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold">
                      {p.count}×
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>
                  {p.examples.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {p.examples.map((ex, j) => (
                        <span
                          key={j}
                          className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-700 dark:text-rose-300"
                        >
                          {ex}
                        </span>
                      ))}
                    </div>
                  )}
                  <p
                    className={cn(
                      "mt-2 flex items-start gap-1.5 rounded bg-emerald-500/10 px-2 py-1 text-xs text-emerald-800 dark:text-emerald-200"
                    )}
                  >
                    <Lightbulb className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
                    {p.fix}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
