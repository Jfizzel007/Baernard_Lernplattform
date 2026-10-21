"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Headphones,
  Loader2,
  Pause,
  Play,
  Repeat,
  Shuffle,
  Volume2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { useTtsPlayer } from "@/lib/audio/useTtsPlayer";
import { useToast } from "@/components/ui/toast";
import { AudioControls } from "@/components/shared/AudioControls";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn, shuffle } from "@/lib/utils";

interface CardData {
  id: string;
  word: string;
  translation: string;
  exampleSentence: string;
  cefrLevel: string;
}

type PlayMode = "word-only" | "with-translation" | "with-example";
type Source = "due" | "all" | "shuffled";

const MODE_OPTIONS: { value: PlayMode; labelKey: PlayMode }[] = [
  { value: "word-only", labelKey: "word-only" },
  { value: "with-translation", labelKey: "with-translation" },
  { value: "with-example", labelKey: "with-example" },
];

const PAUSE_BETWEEN_STAGES_MS = 1500;
const PAUSE_BETWEEN_CARDS_MS = 2500;

/**
 * Hands-free audio loop that walks through the user's vocabulary cards.
 *
 * Three modes:
 *   word-only         — English headword only (good for recall practice)
 *   with-translation  — English headword + German translation
 *   with-example      — English + translation + English example sentence
 *
 * Each card pauses for PAUSE_BETWEEN_STAGES_MS between its parts so the
 * user has a chance to recall before the next prompt arrives.
 *
 * The whole flow is tab-independent — once playing, it keeps going through
 * the queue until paused or every card is exhausted. Designed for commute,
 * gym, washing dishes, etc.
 */
export function AudioOnlyPlayer() {
  const t = useT();
  const { toast } = useToast();
  const cefrLevel = useUserStore((s) => s.cefrLevel);
  const { play, stop } = useTtsPlayer();

  const [cards, setCards] = useState<CardData[] | null>(null);
  const [source, setSource] = useState<Source>("due");
  const [mode, setMode] = useState<PlayMode>("with-translation");
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [stage, setStage] = useState<"idle" | "loading" | "playing" | "pausing">("idle");
  const [shouldRepeat, setShouldRepeat] = useState(false);
  // Bumped to re-run the loop on the same index (Replay while playing,
  // Repeat on a one-card queue).
  const [restartTick, setRestartTick] = useState(0);

  // Keep refs to the queued timeout + run counter so we can cleanly stop
  // mid-playback when the user pauses or skips. Audio lifecycle (fetch,
  // blob URL, playback) is now owned by the useTtsPlayer hook.
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Every playback chain (loop or Replay) takes a fresh id and only goes on
  // while runRef still holds it. Stop/skip/re-run bump it, so a superseded
  // chain bails at its next await instead of talking over the new card.
  const runRef = useRef(0);

  const stopEverything = useCallback(() => {
    runRef.current++;
    stop();
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setStage("idle");
  }, [stop]);

  // Load cards based on the chosen source.
  useEffect(() => {
    setCards(null);
    setIndex(0);
    stopEverything();
    setPlaying(false);

    const url =
      source === "due"
        ? "/api/vocab/due?limit=200"
        : "/api/vocab?limit=500";
    fetch(url)
      .then((r) => r.json())
      .then((d) => {
        let list: CardData[] = (d.cards as CardData[]) ?? [];
        // Prefer current level when shuffling random subset.
        if (source === "shuffled") {
          const matching = list.filter((c) => c.cefrLevel === cefrLevel);
          const pool = matching.length >= 20 ? matching : list;
          list = shuffle(pool).slice(0, 50);
        }
        setCards(list);
      })
      .catch(() => setCards([]));
  }, [source, cefrLevel, stopEverything]);

  /** Plays a TTS clip and resolves once it finishes (or is interrupted). */
  const playClip = useCallback(
    async (text: string, isCancelled: () => boolean): Promise<void> => {
      if (isCancelled()) return;
      setStage("loading");
      // The hook owns fetch + blob URL lifecycle + cache. It resolves the
      // promise when playback ends or fails, matching this function's
      // contract. Stage transitions to "playing" right before await so the
      // UI still shows the active state.
      setStage("playing");
      await play(text);
    },
    [play]
  );

  /** Wait `ms`, but respect a stop signal. */
  const wait = useCallback((ms: number): Promise<void> => {
    setStage("pausing");
    return new Promise((resolve) => {
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        resolve();
      }, ms);
    });
  }, []);

  /** Play a single card's full sequence based on the active mode. */
  const playCard = useCallback(
    async (card: CardData, isCancelled: () => boolean) => {
      try {
        await playClip(card.word, isCancelled);
        if (isCancelled()) return;
        await wait(PAUSE_BETWEEN_STAGES_MS);
        if (isCancelled()) return;

        if (mode !== "word-only") {
          // Translation read in German voice — same engine, just with a
          // German accent hint so it doesn't pronounce DE words English-style.
          await playClip(card.translation, isCancelled);
          if (isCancelled()) return;
          await wait(PAUSE_BETWEEN_STAGES_MS);
          if (isCancelled()) return;
        }

        if (mode === "with-example" && card.exampleSentence) {
          await playClip(card.exampleSentence, isCancelled);
          if (isCancelled()) return;
        }
      } catch (err) {
        // A superseded chain's failure must not toast or stop the live one.
        if (isCancelled()) return;
        toast({
          variant: "error",
          title: t.audioOnly.playFailed,
          description: err instanceof Error ? err.message : String(err),
        });
        throw err;
      }
    },
    [mode, playClip, t.audioOnly.playFailed, toast, wait]
  );

  // Drive the auto-advance loop: whenever `playing` is true and we have a
  // current card, play it and move on. Stops cleanly on pause/skip/end.
  useEffect(() => {
    if (!playing || !cards || cards.length === 0) return;
    if (index >= cards.length) {
      // Defensive: never play past the end — restart from the first card.
      setIndex(0);
      return;
    }
    const runId = ++runRef.current;
    const isCancelled = () => runRef.current !== runId;
    (async () => {
      try {
        await playCard(cards[index], isCancelled);
        if (isCancelled()) return;
        await wait(PAUSE_BETWEEN_CARDS_MS);
        if (isCancelled()) return;
        if (index < cards.length - 1) {
          setIndex((i) => i + 1);
        } else if (shouldRepeat) {
          setIndex(0);
          setRestartTick((n) => n + 1);
        } else {
          // Queue done: rewind to card 1 and pause, so the label never
          // reads "11 / 10" and Play simply starts over.
          setPlaying(false);
          setIndex(0);
          setStage("idle");
        }
      } catch {
        if (!isCancelled()) {
          setPlaying(false);
          setStage("idle");
        }
      }
    })();
    return () => {
      runRef.current++;
      stop();
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [playing, index, cards, playCard, wait, shouldRepeat, stop, restartTick]);

  // Stop everything on unmount so we don't leak audio when navigating away.
  useEffect(() => {
    return () => stopEverything();
  }, [stopEverything]);

  const togglePlay = () => {
    // Play also cancels a running Replay, so the loop is the only chain.
    stopEverything();
    setPlaying(!playing);
  };
  const next = () => {
    stopEverything();
    setIndex((i) => Math.min((cards?.length ?? 1) - 1, i + 1));
  };
  const prev = () => {
    stopEverything();
    setIndex((i) => Math.max(0, i - 1));
  };
  const replay = async () => {
    if (!cards || !cards[index]) return;
    if (playing) {
      // Restart this card inside the loop instead of racing it with a
      // second chain; the loop then carries on as usual.
      setRestartTick((n) => n + 1);
      return;
    }
    stopEverything();
    const runId = ++runRef.current;
    const isCancelled = () => runRef.current !== runId;
    try {
      await playCard(cards[index], isCancelled);
    } catch {
      // already toasted in playCard
    }
    if (!isCancelled()) setStage("idle");
  };

  const current = cards?.[index] ?? null;
  const total = cards?.length ?? 0;

  const stageLabel = useMemo(() => {
    switch (stage) {
      case "loading":
        return t.audioOnly.loadingTts;
      case "playing":
        return t.audioOnly.playingNow;
      case "pausing":
        return t.audioOnly.thinkingTime;
      default:
        return playing ? t.audioOnly.preparing : t.audioOnly.paused;
    }
  }, [stage, playing, t.audioOnly]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t.audioOnly.title}</h1>
        <p className="text-sm text-muted-foreground">{t.audioOnly.subtitle}</p>
      </header>

      <Card className="neon-card">
        <CardHeader className="space-y-3 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="grid h-9 w-9 place-items-center rounded-md bg-gradient-to-br from-amber-400 to-orange-500 text-white">
                <Headphones className="h-4 w-4" />
              </div>
              <CardTitle className="text-base">{t.audioOnly.modeTitle}</CardTitle>
            </div>
            <AudioControls />
          </div>
          <CardDescription>{t.audioOnly.modeDesc}</CardDescription>
          <div className="flex flex-wrap gap-2 pt-1">
            {/* Source selector */}
            <div className="inline-flex items-center rounded-md border border-input bg-background p-0.5 text-xs font-semibold">
              <SourceTab active={source === "due"} onClick={() => setSource("due")}>
                {t.audioOnly.sourceDue}
              </SourceTab>
              <SourceTab active={source === "all"} onClick={() => setSource("all")}>
                {t.audioOnly.sourceAll}
              </SourceTab>
              <SourceTab
                active={source === "shuffled"}
                onClick={() => setSource("shuffled")}
              >
                <Shuffle className="h-3 w-3" />
                {t.audioOnly.sourceShuffled}
              </SourceTab>
            </div>
            {/* Mode selector */}
            <div className="inline-flex items-center rounded-md border border-input bg-background p-0.5 text-xs font-semibold">
              {MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setMode(opt.value)}
                  className={cn(
                    "rounded px-2 py-0.5 transition-colors",
                    mode === opt.value
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t.audioOnly.mode[opt.labelKey]}
                </button>
              ))}
            </div>
            {/* Repeat toggle */}
            <button
              onClick={() => setShouldRepeat((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold transition-colors",
                shouldRepeat
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-input bg-background text-muted-foreground hover:text-foreground"
              )}
              title={t.audioOnly.repeatTooltip}
            >
              <Repeat className="h-3 w-3" />
              {t.audioOnly.repeat}
            </button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {cards === null ? (
            <div className="grid place-items-center py-12 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : cards.length === 0 ? (
            <p className="rounded-md border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
              {source === "due" ? t.audioOnly.emptyDue : t.audioOnly.empty}
            </p>
          ) : (
            <>
              {/* Card display */}
              <div className="rounded-xl border bg-card/40 p-6 text-center">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {t.audioOnly.position(index + 1, total)}
                </div>
                <div className="mt-3 text-3xl font-semibold tracking-tight">
                  {current?.word}
                </div>
                {(mode !== "word-only" || stage === "idle") && (
                  <div className="mt-1 text-sm text-muted-foreground">
                    {current?.translation}
                  </div>
                )}
                {mode === "with-example" && current?.exampleSentence && (
                  <p className="mt-3 text-sm italic text-muted-foreground">
                    "{current.exampleSentence}"
                  </p>
                )}
                <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-[11px] font-medium text-muted-foreground">
                  {stage === "loading" || stage === "playing" ? (
                    <Volume2 className="h-3 w-3 animate-pulse text-primary" />
                  ) : null}
                  {stageLabel}
                </div>
                {current && (
                  <div className="mt-2">
                    <span
                      className={cn(
                        "inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        CEFR_LEVEL_COLORS[current.cefrLevel as CefrLevel]
                      )}
                    >
                      {current.cefrLevel}
                    </span>
                  </div>
                )}
              </div>

              {/* Transport controls */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={prev}
                  disabled={index === 0}
                  aria-label={t.a11y.prevCard}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button size="lg" onClick={togglePlay} className="min-w-[120px]">
                  {playing ? (
                    <>
                      <Pause className="h-4 w-4" />
                      {t.audioOnly.pause}
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      {t.audioOnly.play}
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={next}
                  disabled={index >= total - 1}
                  aria-label={t.a11y.nextCard}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={replay} disabled={!current}>
                  <Repeat className="h-3.5 w-3.5" />
                  {t.audioOnly.replayCard}
                </Button>
              </div>

              {/* Progress bar */}
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all"
                  style={{ width: `${total > 0 ? ((index + 1) / total) * 100 : 0}%` }}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Tips */}
      <Card className="neon-card border-amber-400/30 bg-card/30">
        <CardContent className="p-4 text-xs text-muted-foreground">
          <p className="font-semibold text-foreground">{t.audioOnly.tipsTitle}</p>
          <ul className="mt-2 list-inside list-disc space-y-1">
            <li>{t.audioOnly.tip1}</li>
            <li>{t.audioOnly.tip2}</li>
            <li>{t.audioOnly.tip3}</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function SourceTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 rounded px-2.5 py-0.5 transition-colors",
        active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}
