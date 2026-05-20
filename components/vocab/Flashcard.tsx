"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Check, X as XIcon } from "lucide-react";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { type SrsRating } from "@/lib/srs/scheduler";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { PronunciationBadge } from "@/components/shared/PronunciationBadge";

interface FlashcardProps {
  card: {
    id: string;
    word: string;
    translation: string;
    definition: string;
    exampleSentence: string;
    cefrLevel: string;
    imageUrl?: string | null;
    intervals?: { again: number; hard: number; good: number; easy: number } | null;
  };
  onRate: (rating: SrsRating, opts?: { shortcut?: boolean }) => void;
  disabled?: boolean;
}

function normalizeForCompare(s: string): string {
  return s.toLowerCase().trim().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ");
}

const RATING_STYLE: Record<SrsRating, string> = {
  1: "border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200",
  2: "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200",
  3: "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200",
  4: "border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-sky-200",
};

export function Flashcard({ card, onRate, disabled }: FlashcardProps) {
  const t = useT();
  const reverseReview = useUserStore((s) => s.reverseReview);
  const [revealed, setRevealed] = useState(false);
  const [typed, setTyped] = useState("");

  // Reset typed answer when the card changes.
  useEffect(() => {
    setTyped("");
  }, [card.id]);

  const isCorrectTyped = reverseReview
    ? normalizeForCompare(typed) === normalizeForCompare(card.word)
    : null;

  // Keyboard shortcuts: Space / Enter = reveal; 1-4 = rate; K = know already.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (disabled) return;
      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (!revealed) {
        // In reverse mode the user's typing the answer in an INPUT, so we
        // only trigger reveal on Enter (which fires inside inputs anyway).
        if (e.key === "Enter") {
          e.preventDefault();
          setRevealed(true);
          return;
        }
        if (inEditable) return;
        if (e.key === " ") {
          e.preventDefault();
          setRevealed(true);
        } else if (e.key.toLowerCase() === "k") {
          // 'K' before reveal = "I know this already" shortcut: doesn't count as a real review.
          e.preventDefault();
          onRate(4, { shortcut: true });
        }
        return;
      }
      if (inEditable) return;
      if (e.key === "1") onRate(1);
      else if (e.key === "2") onRate(2);
      else if (e.key === "3" || e.key === " " || e.key === "Enter") onRate(3);
      else if (e.key === "4") onRate(4);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [revealed, disabled, onRate]);

  const ratings: { rating: SrsRating; label: string; days?: number }[] = [
    { rating: 1, label: t.review.again, days: card.intervals?.again },
    { rating: 2, label: t.review.hard, days: card.intervals?.hard },
    { rating: 3, label: t.review.good, days: card.intervals?.good },
    { rating: 4, label: t.review.easy, days: card.intervals?.easy },
  ];

  const formatInterval = (days: number | undefined): string => {
    if (days === undefined) return "";
    if (days === 0) return t.review.intervalToday;
    if (days === 1) return t.review.intervalDay(1);
    if (days < 30) return t.review.intervalDays(days);
    if (days < 365) return t.review.intervalMonths(Math.round(days / 30));
    return t.review.intervalYears(Math.round((days / 365) * 10) / 10);
  };

  // Front side text depends on the mode.
  const frontText = reverseReview ? card.translation : card.word;

  return (
    <Card className="neon-card mx-auto max-w-xl">
      <CardHeader className="items-center text-center">
        <Badge
          variant="outline"
          className={cn("h-5 text-[10px]", CEFR_LEVEL_COLORS[card.cefrLevel as CefrLevel])}
        >
          {card.cefrLevel}
        </Badge>
        {card.imageUrl && !revealed && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={card.imageUrl}
            alt=""
            className="mt-4 h-32 w-full max-w-xs rounded-md object-cover"
            loading="lazy"
          />
        )}
        <div className="mt-4 text-3xl font-semibold tracking-tight">{frontText}</div>
        {!reverseReview && (
          <PronunciationBadge word={card.word} className="mt-2" />
        )}
        {reverseReview && !revealed && (
          <p className="mt-1 text-xs text-muted-foreground">
            {t.review.reverseHint}
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-6">
        {revealed ? (
          <div className="space-y-4 animate-fade-in">
            {reverseReview && (
              <div className="flex flex-col items-center gap-1.5 text-center">
                <div className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
                  {card.word}
                </div>
                <PronunciationBadge word={card.word} />
              </div>
            )}
            <div className="text-center">
              <div className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
                {t.review.translation}
              </div>
              <div className="mt-1 text-xl font-medium">{card.translation}</div>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t.review.definition}
              </div>
              <p className="text-sm">{card.definition}</p>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t.review.example}
              </div>
              <p className="rounded-md bg-muted/40 px-3 py-2 text-sm italic">
                "{card.exampleSentence}"
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
              {ratings.map((r) => (
                <button
                  key={r.rating}
                  onClick={() => onRate(r.rating)}
                  disabled={disabled}
                  className={cn(
                    "relative flex flex-col items-center justify-center gap-0.5 rounded-lg border px-3 py-3 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50",
                    RATING_STYLE[r.rating]
                  )}
                >
                  <kbd className="absolute right-1.5 top-1.5 hidden rounded border border-current/30 bg-background/40 px-1 text-[9px] font-mono opacity-60 sm:block">
                    {r.rating}
                  </kbd>
                  <span>{r.label}</span>
                  {r.days !== undefined && (
                    <span className="text-[10px] font-normal opacity-75">
                      {formatInterval(r.days)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-6">
            {reverseReview ? (
              <>
                <Input
                  autoFocus
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      setRevealed(true);
                    }
                  }}
                  placeholder={t.review.reverseTypePlaceholder}
                  aria-label={t.a11y.reverseTranslationField}
                  className="max-w-xs text-center"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                />
                {typed.length > 0 && (
                  <div
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
                      isCorrectTyped
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    )}
                  >
                    {isCorrectTyped ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <XIcon className="h-3 w-3" />
                    )}
                    {isCorrectTyped ? t.review.matched : t.review.notYet}
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">{t.review.recallHint}</p>
            )}
            <Button onClick={() => setRevealed(true)} size="lg">
              {t.review.showAnswer}
              <kbd className="ml-2 hidden rounded border border-current/30 bg-background/30 px-1.5 py-0.5 text-[10px] font-mono opacity-70 sm:inline-block">
                Space
              </kbd>
            </Button>
            <button
              type="button"
              onClick={() => onRate(4, { shortcut: true })}
              disabled={disabled}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-primary hover:underline disabled:opacity-50"
            >
              {t.review.knowAlready}
              <kbd className="hidden rounded border border-current/30 px-1 text-[9px] font-mono opacity-70 sm:inline-block">
                K
              </kbd>
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
