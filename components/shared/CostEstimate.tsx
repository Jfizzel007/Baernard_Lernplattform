"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign } from "lucide-react";
import { useT } from "@/lib/i18n";

interface BreakdownItem {
  key: string;
  calls: number;
  cost: number;
}

interface Costs {
  totalUsd: number;
  breakdown: BreakdownItem[];
  note: string;
}

const LABEL_KEYS: Record<
  string,
  "chat" | "vocabExtract" | "clozeGen" | "clozeGrade" | "listeningGen" | "listeningGrade" | "pronunciationGen" | "writingGen" | "writingGrade" | "levelTestGen" | "levelTestGrade"
> = {
  chat: "chat",
  vocabExtract: "vocabExtract",
  clozeGen: "clozeGen",
  clozeGrade: "clozeGrade",
  listeningGen: "listeningGen",
  listeningGrade: "listeningGrade",
  pronunciationGen: "pronunciationGen",
  writingGen: "writingGen",
  writingGrade: "writingGrade",
  levelTestGen: "levelTestGen",
  levelTestGrade: "levelTestGrade",
};

export function CostEstimate() {
  const t = useT();
  const [costs, setCosts] = useState<Costs | null>(null);

  useEffect(() => {
    fetch("/api/stats/costs")
      .then((r) => r.json())
      .then(setCosts)
      .catch(() => setCosts(null));
  }, []);

  return (
    <Card className="neon-card">
      <CardHeader>
        <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg brand-gradient-bg text-white">
          <DollarSign className="h-4 w-4" />
        </div>
        <CardTitle className="mt-3">{t.settings.costsTitle}</CardTitle>
        <CardDescription>{t.settings.costsDesc}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {!costs ? (
          <p className="text-sm text-muted-foreground">…</p>
        ) : (
          <>
            <div className="flex items-baseline justify-between">
              <div className="text-3xl font-semibold">
                ${costs.totalUsd.toFixed(2)}
              </div>
              <div className="text-xs text-muted-foreground">{t.settings.totalEstimate}</div>
            </div>
            <div className="space-y-1.5">
              {costs.breakdown
                .filter((b) => b.calls > 0)
                .sort((a, b) => b.cost - a.cost)
                .map((b) => (
                  <div
                    key={b.key}
                    className="flex items-center justify-between rounded-md border bg-card/40 px-3 py-1.5 text-xs"
                  >
                    <span>{t.settings.costLabels[LABEL_KEYS[b.key] ?? "chat"]}</span>
                    <span className="text-muted-foreground">
                      {b.calls}× ·{" "}
                      <span className="font-medium text-foreground">
                        ${b.cost.toFixed(b.cost < 0.1 ? 4 : 2)}
                      </span>
                    </span>
                  </div>
                ))}
            </div>
            <p className="text-xs text-muted-foreground">{costs.note}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
