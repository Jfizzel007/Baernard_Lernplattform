"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Loader2, ArrowLeft, AlertCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";

interface ForgottenCard {
  id: string;
  word: string;
  translation: string;
  definition: string;
  exampleSentence: string;
  cefrLevel: string;
  againCount: number;
  hardCount: number;
  totalReviews: number;
}

export function ForgottenWordsClient() {
  const t = useT();
  const [cards, setCards] = useState<ForgottenCard[] | null>(null);

  useEffect(() => {
    fetch("/api/vocab/forgotten?limit=20")
      .then((r) => r.json())
      .then((d) => setCards((d.cards ?? []) as ForgottenCard[]))
      .catch(() => setCards([]));
  }, []);

  if (cards === null) {
    return (
      <div className="grid min-h-[40vh] place-items-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/vocabulary">
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.vocabulary.title}
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t.forgotten.title}
          </h1>
          <p className="text-sm text-muted-foreground">{t.forgotten.subtitle}</p>
        </div>
      </header>

      {cards.length === 0 ? (
        <Card className="neon-card">
          <CardHeader>
            <div className="flex items-start gap-3">
              <div className="relative h-16 w-16 shrink-0">
                <Image
                  src="/mascot/bear-happy.png"
                  alt=""
                  fill
                  sizes="64px"
                  className="object-contain"
                />
              </div>
              <div>
                <CardTitle>{t.forgotten.emptyTitle}</CardTitle>
                <CardDescription>{t.forgotten.emptyDesc}</CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c, idx) => {
            const errorRate = Math.round(
              ((c.againCount + 0.5 * c.hardCount) / c.totalReviews) * 100
            );
            return (
              <Card key={c.id} className="neon-card overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-mono text-muted-foreground">
                        #{idx + 1}
                      </span>
                      <CardTitle className="text-lg">{c.word}</CardTitle>
                    </div>
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-5 text-[10px]",
                        CEFR_LEVEL_COLORS[c.cefrLevel as CefrLevel]
                      )}
                    >
                      {c.cefrLevel}
                    </Badge>
                  </div>
                  <CardDescription>{c.translation}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 pb-4 text-sm">
                  <p className="text-muted-foreground">{c.definition}</p>
                  <p className="rounded-md bg-muted/40 px-3 py-2 text-xs italic">
                    "{c.exampleSentence}"
                  </p>
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 text-destructive">
                      <AlertCircle className="h-3 w-3" />
                      {t.forgotten.errorRate(errorRate)}
                    </span>
                    <span className="text-muted-foreground">
                      {t.forgotten.reviewStats(c.againCount + c.hardCount, c.totalReviews)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
