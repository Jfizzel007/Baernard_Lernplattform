"use client";

import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { Loader2, Sparkles, RotateCw, Plus, ArrowLeftRight, ClipboardList, GraduationCap, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Flashcard } from "@/components/vocab/Flashcard";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { SrsRating } from "@/lib/srs/scheduler";

interface VocabCard {
  id: string;
  word: string;
  translation: string;
  definition: string;
  exampleSentence: string;
  cefrLevel: string;
  nextReviewAt: string;
  intervals?: { again: number; hard: number; good: number; easy: number } | null;
}

const BONUS_STEP = 15;

interface Mastery {
  level: string;
  totalCards: number;
  knownCards: number;
  knownRatio: number;
  clozePassed: boolean;
  levelTestPassed: boolean;
  recommendation: "doCloze" | "doTest" | "alreadyPassed" | null;
}

export default function ReviewClient() {
  const t = useT();
  const reverseReview = useUserStore((s) => s.reverseReview);
  const setReverseReview = useUserStore((s) => s.setReverseReview);
  const dailyNewLimit = useUserStore((s) => s.dailyNewLimit);
  const cefrLevel = useUserStore((s) => s.cefrLevel);
  // Pick up `?bonus=N` from the URL (Vocabulary's "Keep learning" CTA sends users
  // here with a bonus pre-loaded so they don't have to click "More today" first).
  // `?levels=A1,A2` is the level-subset filter (omit → all levels).
  const searchParams = useSearchParams();
  const initialBonus = Math.max(
    0,
    Math.min(200, parseInt(searchParams.get("bonus") ?? "0", 10) || 0)
  );
  const levelsParam = searchParams.get("levels") ?? "";
  const [cards, setCards] = useState<VocabCard[] | null>(null);
  const [index, setIndex] = useState(0);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [bonus, setBonus] = useState(initialBonus);
  const [loadingBonus, setLoadingBonus] = useState(false);
  const [mastery, setMastery] = useState<Mastery | null>(null);

  const loadCards = useCallback(
    async (bonusValue: number) => {
      const params = new URLSearchParams();
      params.set("limit", String(dailyNewLimit));
      if (bonusValue > 0) params.set("bonus", String(bonusValue));
      if (levelsParam) params.set("levels", levelsParam);
      const res = await fetch(`/api/vocab/due?${params.toString()}`);
      const d = await res.json();
      return (d.cards ?? []) as VocabCard[];
    },
    [dailyNewLimit, levelsParam]
  );

  useEffect(() => {
    loadCards(initialBonus)
      .then(setCards)
      .catch(() => setCards([]));
  }, [loadCards, initialBonus]);

  // Load mastery info when the session is finished — drives the recommendation banner.
  useEffect(() => {
    if (cards && cards.length > 0 && index >= cards.length) {
      fetch(`/api/vocab/level-mastery?level=${cefrLevel}`)
        .then((r) => r.json())
        .then((m) => setMastery(m as Mastery))
        .catch(() => setMastery(null));
    }
  }, [cards, index, cefrLevel]);

  const requestMore = async () => {
    setLoadingBonus(true);
    try {
      const newBonus = bonus + BONUS_STEP;
      const fresh = await loadCards(newBonus);
      // Replace the queue with a fresh batch. Already-reviewed cards are NOT
      // in `fresh` (their nextReviewAt was pushed / they're no longer new),
      // so restart at 0 — indexing by reviewedCount would skip unseen cards
      // or land past the end. The server returns limit+bonus new cards, so
      // cap at one step to give exactly "+N more".
      setCards(fresh.slice(0, BONUS_STEP));
      setBonus(newBonus);
      setIndex(0);
    } finally {
      setLoadingBonus(false);
    }
  };

  if (cards === null) {
    return (
      <div className="grid min-h-[40vh] place-items-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="space-y-4">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">{t.review.title}</h1>
        </header>
        <Card className="neon-card">
          <CardHeader>
            <div className="flex items-start gap-4">
              {/* Bored bear — nothing to review, the bear is taking a break too. */}
              <div className="relative hidden h-20 w-20 shrink-0 sm:block">
                <Image
                  src="/mascot/bear-bored.png"
                  alt=""
                  fill
                  sizes="80px"
                  className="object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.18)]"
                />
              </div>
              <div className="flex-1">
                <CardTitle className="mt-2">{t.review.allCaughtUp}</CardTitle>
                <CardDescription>{t.review.allCaughtUpDesc}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex gap-2">
            <Button asChild variant="outline">
              <Link href="/vocabulary">{t.review.viewAll}</Link>
            </Button>
            <Button asChild>
              <Link href="/conversation">{t.vocabulary.startConversation}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (index >= cards.length) {
    return (
      <div className="space-y-4">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">{t.review.doneTitle}</h1>
        </header>
        <Card className="neon-card">
          <CardHeader>
            <div className="flex items-start gap-4">
              {/* Celebration bear — only shows once we have something to
                  celebrate (reviewedCount > 0), so the empty-deck path
                  doesn't get a "yay you did 0 cards" vibe. */}
              {reviewedCount > 0 ? (
                <div className="relative hidden h-20 w-20 shrink-0 sm:block">
                  <Image
                    src="/mascot/bear-laughing.png"
                    alt=""
                    fill
                    sizes="80px"
                    className="object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.18)]"
                  />
                </div>
              ) : (
                <Sparkles className="h-5 w-5 text-primary" />
              )}
              <div className="flex-1">
                <CardTitle className="mt-2">{t.review.doneText(reviewedCount)}</CardTitle>
                <CardDescription>{t.review.doneSubtext}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button onClick={requestMore} disabled={loadingBonus}>
              {loadingBonus ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {t.review.moreToday(BONUS_STEP)}
            </Button>
            <Button asChild variant="outline">
              <Link href="/vocabulary">{t.review.viewAll}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/conversation">{t.nav.conversation}</Link>
            </Button>
          </CardContent>
        </Card>

        {mastery && mastery.recommendation && (
          <Card
            className={cn(
              "neon-card",
              mastery.recommendation === "doTest" && "border-amber-400/50 bg-amber-500/5",
              mastery.recommendation === "doCloze" && "border-primary/40 bg-primary/5",
              mastery.recommendation === "alreadyPassed" &&
                "border-emerald-500/40 bg-emerald-500/5"
            )}
          >
            <CardHeader>
              {mastery.recommendation === "doTest" ? (
                <GraduationCap className="h-5 w-5 text-amber-500" />
              ) : mastery.recommendation === "alreadyPassed" ? (
                <Trophy className="h-5 w-5 text-emerald-500" />
              ) : (
                <ClipboardList className="h-5 w-5 text-primary" />
              )}
              <CardTitle className="mt-2 text-base">
                {mastery.recommendation === "doTest"
                  ? t.review.recommendDoTest.title(mastery.level)
                  : mastery.recommendation === "alreadyPassed"
                    ? t.review.recommendAlreadyPassed.title(mastery.level)
                    : t.review.recommendDoCloze.title(mastery.level)}
              </CardTitle>
              <CardDescription>
                {mastery.recommendation === "doTest"
                  ? t.review.recommendDoTest.desc(
                      mastery.knownCards,
                      mastery.totalCards
                    )
                  : mastery.recommendation === "alreadyPassed"
                    ? t.review.recommendAlreadyPassed.desc
                    : t.review.recommendDoCloze.desc(
                        mastery.knownCards,
                        mastery.totalCards
                      )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {mastery.recommendation === "doTest" && (
                <Button asChild>
                  <Link href="/lessons">
                    <GraduationCap className="h-4 w-4" />
                    {t.review.recommendDoTest.cta}
                  </Link>
                </Button>
              )}
              {mastery.recommendation === "doCloze" && (
                <Button asChild>
                  <Link href="/lessons">
                    <ClipboardList className="h-4 w-4" />
                    {t.review.recommendDoCloze.cta}
                  </Link>
                </Button>
              )}
              {mastery.recommendation === "alreadyPassed" && (
                <Button asChild variant="outline">
                  <Link href="/lessons">
                    {t.review.recommendAlreadyPassed.cta}
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  const current = cards[index];
  const total = cards.length;

  const submit = async (rating: SrsRating, opts?: { shortcut?: boolean }) => {
    setSubmitting(true);
    try {
      const wasShortcut = opts?.shortcut === true;
      await fetch(`/api/vocab/${current.id}/review`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating, shortcut: wasShortcut }),
      });
      setReviewedCount((c) => c + 1);
      setIndex((i) => i + 1);
      // Mirror the server-side rule: shortcut reviews don't count toward the daily goal.
      if (!wasShortcut) {
        useUserStore.getState().trackGoal("vocab", 1);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const skip = () => setIndex((i) => i + 1);

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t.review.title}</h1>
          <p className="text-sm text-muted-foreground">
            {t.review.counter(index + 1, total, reviewedCount)}
            {bonus > 0 && (
              <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                +{bonus}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setReverseReview(!reverseReview)}
            disabled={submitting}
            className={cn(
              "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors",
              reverseReview
                ? "border-primary bg-primary/10 text-primary"
                : "border-input bg-background text-muted-foreground hover:text-foreground"
            )}
            aria-pressed={reverseReview}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            {reverseReview ? t.review.reverseOn : t.review.reverseOff}
          </button>
          <Button variant="ghost" size="sm" onClick={skip} disabled={submitting}>
            <RotateCw className="h-3.5 w-3.5" />
            {t.common.skip}
          </Button>
        </div>
      </header>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${((reviewedCount + (index - reviewedCount)) / total) * 100}%` }}
        />
      </div>

      <Flashcard
        key={current.id}
        card={current}
        onRate={submit}
        disabled={submitting}
      />
    </div>
  );
}
