"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, Flame } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n";
import type { StreakSnapshot } from "@/lib/streak";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";

interface SampleCard {
  id: string;
  word: string;
  translation: string;
  definition: string;
  exampleSentence: string;
  cefrLevel: string;
  nextReviewAt: string;
  isDue: boolean;
}

export function WordOfDay() {
  const t = useT();
  const [card, setCard] = useState<SampleCard | null | undefined>(undefined);
  const [streak, setStreak] = useState<StreakSnapshot | null>(null);

  useEffect(() => {
    fetch("/api/vocab/sample")
      .then((r) => r.json())
      .then((d) => setCard(d.card ?? null))
      .catch(() => setCard(null));
    fetch("/api/streak")
      .then((r) => r.json())
      .then(setStreak)
      .catch(() => setStreak(null));
  }, []);

  if (card === undefined) return null; // not loaded yet — keep markup quiet

  return (
    <Card className="neon-card overflow-hidden">
      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            {t.wordOfDay.title}
            {streak && streak.current > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                <Flame className="h-3 w-3" />
                {t.streak.days(streak.current)}
              </span>
            )}
          </div>
          {card ? (
            <div className="mt-2">
              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-semibold tracking-tight">{card.word}</span>
                <span className="text-base text-muted-foreground">{card.translation}</span>
                <Badge
                  variant="outline"
                  className={cn(
                    "h-5 text-[10px]",
                    CEFR_LEVEL_COLORS[card.cefrLevel as CefrLevel]
                  )}
                >
                  {card.cefrLevel}
                </Badge>
              </div>
              <p className="mt-1 text-sm italic text-muted-foreground">
                "{card.exampleSentence}"
              </p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">{t.wordOfDay.none}</p>
          )}
        </div>
        {card && (
          <Button asChild>
            <Link href="/vocabulary/review">{t.wordOfDay.cta}</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
