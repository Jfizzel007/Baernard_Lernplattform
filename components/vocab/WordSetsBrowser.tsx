"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Loader2, Plus, Check, GraduationCap } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { CURATED_SET_LIST, type CuratedSet } from "@/lib/vocab-sets";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";

/**
 * Browse the available curated word sets (Cambridge YLE Pre A1 / A1 / A2,
 * plus the hand-picked CEFR ladder, false friends, and topic packs).
 * One-click import into the FSRS deck.
 *
 * Lives at /vocabulary/sets — the natural home next to the user's existing
 * vocabulary collection.
 */
export function WordSetsBrowser() {
  const t = useT();
  const language = useUserStore((s) => s.language);
  const [openSet, setOpenSet] = useState<CuratedSet | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        {openSet ? (
          <Button variant="ghost" size="sm" onClick={() => setOpenSet(null)}>
            <ArrowLeft className="h-4 w-4" />
            {t.lessons.sets.back}
          </Button>
        ) : (
          <Button asChild variant="ghost" size="sm">
            <Link href="/vocabulary">
              <ArrowLeft className="h-4 w-4" />
              {t.lessons.sets.backToVocabulary}
            </Link>
          </Button>
        )}
      </div>

      {!openSet ? (
        <div className="grid gap-4 md:grid-cols-2">
          {CURATED_SET_LIST.map((set) => (
            <Card
              key={set.id}
              className="neon-card cursor-pointer transition-transform hover:-translate-y-0.5"
              onClick={() => setOpenSet(set)}
              role="button"
              tabIndex={0}
              aria-label={set.title[language]}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setOpenSet(set);
                }
              }}
            >
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-lg">{set.title[language]}</CardTitle>
                  <Badge
                    variant="outline"
                    className={cn(
                      "h-5 text-[10px]",
                      CEFR_LEVEL_COLORS[set.cefrLevel as CefrLevel]
                    )}
                  >
                    {set.cefrLevel}
                  </Badge>
                </div>
                {set.source?.kind === "cambridge-yle" && (
                  <div className="mt-1 inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300 w-fit">
                    <GraduationCap className="h-3 w-3" />
                    {t.lessons.sets.cambridgeOfficial}
                  </div>
                )}
                <CardDescription>{set.description[language]}</CardDescription>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {t.lessons.sets.wordsCount(set.words.length)}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <SetDetail set={openSet} />
      )}
    </div>
  );
}

function SetDetail({ set }: { set: CuratedSet }) {
  const t = useT();
  const language = useUserStore((s) => s.language);
  const dailyLimit = useUserStore((s) => s.dailyNewLimit);
  const { toast } = useToast();
  const [adding, setAdding] = useState(false);
  const [done, setDone] = useState<{ added: number; skipped: number } | null>(null);

  const importSet = async () => {
    setAdding(true);
    try {
      const res = await fetch("/api/vocab/import-set", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ setId: set.id, dailyLimit }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Import failed");
      setDone({ added: data.added, skipped: data.skipped });
      toast({
        variant: "success",
        title: t.lessons.sets.added(data.added, data.skipped),
      });
    } catch (err) {
      toast({
        variant: "error",
        title: t.lessons.sets.addFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="neon-card">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-xl">{set.title[language]}</CardTitle>
            <Badge
              variant="outline"
              className={cn(
                "h-5 text-[10px]",
                CEFR_LEVEL_COLORS[set.cefrLevel as CefrLevel]
              )}
            >
              {set.cefrLevel}
            </Badge>
          </div>
          {set.source?.kind === "cambridge-yle" && (
            <div className="mt-1 inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300 w-fit">
              <GraduationCap className="h-3 w-3" />
              {t.lessons.sets.cambridgeOfficial}
            </div>
          )}
          <CardDescription>{set.description[language]}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={importSet} disabled={adding || !!done}>
            {adding ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t.lessons.sets.adding}
              </>
            ) : done ? (
              <>
                <Check className="h-4 w-4" />
                {t.lessons.sets.added(done.added, done.skipped)}
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                {t.lessons.sets.addAll(set.words.length)}
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {set.words.map((w) => (
          <div
            key={w.word}
            className="rounded-lg border bg-card/40 p-3 text-sm"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">{w.word}</span>
              <span className="text-xs text-muted-foreground">{w.translation}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{w.definition}</p>
            <p className="mt-1 text-xs italic">"{w.exampleSentence}"</p>
          </div>
        ))}
      </div>
    </div>
  );
}
