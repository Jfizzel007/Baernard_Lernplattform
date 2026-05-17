"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, Volume2, Check, X, RefreshCw, Sparkles } from "lucide-react";
import { playBlob, type BlobPlayback } from "@/lib/audio/playBlob";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { AudioControls } from "@/components/shared/AudioControls";
import { useToast } from "@/components/ui/toast";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";

interface VocabCard {
  id: string;
  word: string;
  translation: string;
  cefrLevel: string;
}

interface Props {
  level: CefrLevel;
  onBack: () => void;
}

const BATCH_SIZE = 8;

function normalize(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ");
}

export function AudioDrillPlayer({ level, onBack }: Props) {
  const t = useT();
  const { toast } = useToast();
  const ttsVoice = useUserStore((s) => s.ttsVoice);
  const ttsSpeed = useUserStore((s) => s.ttsSpeed);
  const ttsAccent = useUserStore((s) => s.ttsAccent);

  const [cards, setCards] = useState<VocabCard[] | null>(null);
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const playbackRef = useRef<BlobPlayback | null>(null);

  // Stop any in-flight TTS playback on unmount so the Blob URL is released.
  useEffect(() => {
    return () => {
      playbackRef.current?.stop();
      playbackRef.current = null;
    };
  }, []);

  useEffect(() => {
    fetch("/api/vocab")
      .then((r) => r.json())
      .then((d) => {
        const all = (d.cards as VocabCard[]) ?? [];
        // Prefer this level's cards; fall back to any.
        const matching = all.filter((c) => c.cefrLevel === level);
        const pool = matching.length >= BATCH_SIZE ? matching : all;
        const shuffled = pool.slice().sort(() => Math.random() - 0.5).slice(0, BATCH_SIZE);
        setCards(shuffled);
      })
      .catch(() => setCards([]));
  }, [level]);

  const current = cards?.[index];
  const isCorrect = current ? normalize(typed) === normalize(current.word) : false;

  const playWord = async () => {
    if (!current || loadingAudio) return;
    setLoadingAudio(true);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: current.word,
          voice: ttsVoice,
          speed: ttsSpeed,
          accent: ttsAccent,
        }),
      });
      if (!res.ok) throw new Error("TTS failed");
      const blob = await res.blob();
      playbackRef.current?.stop();
      playbackRef.current = playBlob(blob);
    } catch (err) {
      toast({
        variant: "error",
        title: t.lessons.audioDrill.playFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setLoadingAudio(false);
    }
  };

  // Auto-play the first word as soon as cards arrive.
  useEffect(() => {
    if (cards && cards.length > 0 && index === 0 && !revealed) {
      void playWord();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards]);

  const submit = () => {
    if (!current) return;
    setRevealed(true);
    setResults((prev) => [...prev, isCorrect]);
    useUserStore.getState().trackGoal("audioDrill", 1);
  };

  const next = () => {
    if (!cards) return;
    setIndex((i) => i + 1);
    setTyped("");
    setRevealed(false);
  };

  if (cards === null) {
    return (
      <div className="grid min-h-[40vh] place-items-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
          {t.lessons.sets.back}
        </Button>
        <div className="flex items-center gap-2">
          <AudioControls />
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-semibold",
              CEFR_LEVEL_COLORS[level]
            )}
          >
            {level}
          </span>
        </div>
      </div>

      {cards.length === 0 ? (
        <Card className="neon-card">
          <CardContent className="pt-6 text-sm text-muted-foreground">
            {t.lessons.audioDrill.empty}
          </CardContent>
        </Card>
      ) : index >= cards.length ? (
        <Card className="neon-card">
          <CardContent className="space-y-3 pt-6">
            <div className="text-2xl font-semibold">
              {results.filter(Boolean).length} / {results.length}{" "}
              {t.lessons.audioDrill.correct}
            </div>
            <Button
              onClick={() => {
                setIndex(0);
                setRevealed(false);
                setTyped("");
                setResults([]);
                setCards((prev) => (prev ? prev.slice().sort(() => Math.random() - 0.5) : prev));
              }}
            >
              <Sparkles className="h-4 w-4" />
              {t.lessons.audioDrill.tryAgain}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="neon-card">
          <CardHeader>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {index + 1} / {cards.length}
              </span>
              <span>{t.lessons.audioDrill.intro}</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-center gap-3">
              <Button onClick={playWord} disabled={loadingAudio} size="lg">
                {loadingAudio ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
                {t.lessons.audioDrill.replay}
              </Button>
            </div>
            <Input
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !revealed) {
                  e.preventDefault();
                  submit();
                } else if (e.key === "Enter" && revealed) {
                  e.preventDefault();
                  next();
                }
              }}
              disabled={revealed}
              placeholder={t.lessons.audioDrill.typePlaceholder}
              className="text-center text-lg"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
            {revealed && (
              <div
                className={cn(
                  "flex items-start gap-2 rounded-md border p-3 text-sm",
                  isCorrect
                    ? "border-emerald-500/40 bg-emerald-500/5"
                    : "border-rose-500/40 bg-rose-500/5"
                )}
              >
                {isCorrect ? (
                  <Check className="mt-0.5 h-4 w-4 text-emerald-500" />
                ) : (
                  <X className="mt-0.5 h-4 w-4 text-rose-500" />
                )}
                <div className="flex-1">
                  <div>
                    <span className="text-xs text-muted-foreground">
                      {t.lessons.audioDrill.expected}{" "}
                    </span>
                    <span className="font-semibold">{current!.word}</span>
                    <span className="ml-2 text-xs italic text-muted-foreground">
                      {current!.translation}
                    </span>
                  </div>
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2">
              {!revealed ? (
                <Button onClick={submit} disabled={typed.trim().length === 0}>
                  {t.lessons.audioDrill.check}
                </Button>
              ) : (
                <Button onClick={next}>
                  <RefreshCw className="h-4 w-4" />
                  {t.lessons.audioDrill.next}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
