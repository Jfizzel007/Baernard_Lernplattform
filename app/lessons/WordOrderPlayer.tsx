"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  X as XIcon,
  Sparkles,
  Loader2,
  Lightbulb,
  Undo2,
  ListOrdered,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";
import { isAcceptableWordOrder } from "@/lib/wordOrder";

interface Item {
  /** Model answer: the chips are cut from it and it's shown when the learner is wrong. */
  correct: string;
  /** Every correct ordering (incl. `correct`). Missing on exercises stored before it existed. */
  acceptable?: string[];
  german: string;
  rule: string;
}

interface Content {
  cefrLevel: CefrLevel;
  topic: string;
  items: Item[];
}

interface Exercise {
  id: string;
  content: Content;
}

interface Props {
  level: CefrLevel;
  onBack: () => void;
}

/**
 * Word-order ("Satzbau") drill — click-to-arrange word chips into the
 * correct English sentence. Specifically targets German V2-rule
 * interference and adverb placement, which are the #1 word-order
 * pitfalls for German speakers.
 *
 * Click a word in the bank → it moves to your sentence.
 * Click a word in your sentence → it moves back to the bank.
 * Punctuation is treated as part of the previous word so we don't end
 * up with "Hello , world ." — feels more natural.
 */
export function WordOrderPlayer({ level, onBack }: Props) {
  const t = useT();
  const { toast } = useToast();
  const [topic, setTopic] = useState("");
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [generating, setGenerating] = useState(false);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  // Tracks the user's typed sentence per item so the attempt POST sends
  // real per-item answers (not "(prior)"). Persisted across the round.
  const userSentencesRef = useRef<string[]>([]);
  // Synchronous double-submit guard for the final-item attempt POST so
  // a rage-click on Next doesn't create two ExerciseAttempt rows.
  const attemptSubmittedRef = useRef(false);

  const generate = async () => {
    setGenerating(true);
    setExercise(null);
    setResults([]);
    setIndex(0);
    userSentencesRef.current = [];
    attemptSubmittedRef.current = false;
    try {
      const res = await fetch("/api/exercises/word-order", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ level, topic: topic.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setExercise(data.exercise as Exercise);
    } catch (err) {
      toast({
        variant: "error",
        title: t.lessons.wordOrder.generateFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
          {t.lessons.sets.back}
        </Button>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-semibold",
            CEFR_LEVEL_COLORS[level]
          )}
        >
          {level}
        </span>
      </div>

      {!exercise && (
        <Card className="neon-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="grid h-9 w-9 place-items-center rounded-md bg-gradient-to-br from-cyan-500 to-blue-500 text-white">
                <ListOrdered className="h-4 w-4" />
              </div>
              <CardTitle>{t.lessons.wordOrder.cardTitle}</CardTitle>
            </div>
            <CardDescription>{t.lessons.wordOrder.intro}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={t.lessons.wordOrder.topicPlaceholder}
              aria-label={t.a11y.topicField}
            />
            <Button onClick={generate} disabled={generating} className="w-full">
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.lessons.wordOrder.generating}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {t.lessons.wordOrder.generate}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {exercise && index < exercise.content.items.length && (
        <SentenceRound
          item={exercise.content.items[index]}
          itemNumber={index + 1}
          total={exercise.content.items.length}
          level={level}
          onResult={(ok, userSentence) => {
            // Record this item's user sentence for the eventual attempt POST.
            userSentencesRef.current[index] = userSentence;
            const nextResults = [...results, ok];
            setResults(nextResults);
            useUserStore.getState().trackGoal("grammar", 1);
            // If this was the last item, persist the round so it shows up
            // in stats/mistake aggregation. Fire-and-forget; don't block UX.
            // Guarded against rage-clicks via attemptSubmittedRef.
            if (
              index + 1 >= exercise.content.items.length &&
              !attemptSubmittedRef.current
            ) {
              attemptSubmittedRef.current = true;
              const items = exercise.content.items.map((_, i) => ({
                user: userSentencesRef.current[i] ?? "",
                correct: nextResults[i] ?? false,
              }));
              const correct = nextResults.filter(Boolean).length;
              void fetch(`/api/exercises/word-order/${exercise.id}/attempt`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                  items,
                  score: correct / nextResults.length,
                }),
              }).catch(() => {
                /* stats-only failure */
              });
            }
            setIndex((i) => i + 1);
          }}
        />
      )}

      {exercise && index >= exercise.content.items.length && (
        <Card className="neon-card">
          <CardContent className="space-y-3 pt-6">
            <div className="text-3xl font-semibold">
              {results.filter(Boolean).length} / {results.length}
            </div>
            <p className="text-sm text-muted-foreground">
              {t.lessons.wordOrder.summary(
                results.filter(Boolean).length,
                results.length
              )}
            </p>
            <Button onClick={generate}>
              <Sparkles className="h-4 w-4" />
              {t.lessons.wordOrder.newRound}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function SentenceRound({
  item,
  itemNumber,
  total,
  level,
  onResult,
}: {
  item: Item;
  itemNumber: number;
  total: number;
  level: CefrLevel;
  onResult: (correct: boolean, userSentence: string) => void;
}) {
  const t = useT();

  // Tokenize the correct sentence into chips. Punctuation stays attached
  // to the previous word so chips read "morning." instead of "morning" ".".
  const chips = useMemo(() => tokenizeSentence(item.correct), [item.correct]);

  // Bank starts as a shuffled copy of all chips, sentence starts empty.
  // Tracked by the original chip index so duplicates (e.g. "the" twice)
  // stay distinct and the click-to-move toggles work cleanly.
  const [bank, setBank] = useState<number[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setBank(shuffle(chips.map((_, i) => i)));
    setPicked([]);
    setRevealed(false);
  }, [chips]);

  const moveToPicked = (idx: number) => {
    if (revealed) return;
    setBank((b) => b.filter((i) => i !== idx));
    setPicked((p) => [...p, idx]);
  };
  const moveToBank = (idx: number) => {
    if (revealed) return;
    setPicked((p) => p.filter((i) => i !== idx));
    setBank((b) => [...b, idx]);
  };
  const reset = () => {
    setBank(shuffle(chips.map((_, i) => i)));
    setPicked([]);
  };

  const userSentence = picked.map((i) => chips[i]).join(" ").replace(/\s+([.,!?;:])/g, "$1");
  // Several orders can be right (adverb placement): accept any listed one.
  const ok = isAcceptableWordOrder(userSentence, item);

  return (
    <Card className="neon-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="tabular-nums">
            {itemNumber} / {total}
          </span>
          <Badge level={level} />
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all"
            style={{ width: `${((itemNumber - 1) / total) * 100}%` }}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* German prompt */}
        <div className="rounded-md border bg-card/40 p-3">
          <p className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
            {t.lessons.wordOrder.germanLabel}
          </p>
          <p className="mt-1 text-base">{item.german}</p>
        </div>

        {/* User's sentence area */}
        <div
          className={cn(
            "min-h-[64px] rounded-lg border-2 border-dashed p-3 transition-colors",
            revealed
              ? ok
                ? "border-emerald-500/50 bg-emerald-500/5"
                : "border-rose-500/50 bg-rose-500/5"
              : "border-input bg-card/40"
          )}
        >
          {picked.length === 0 ? (
            <p className="text-sm italic text-muted-foreground">
              {t.lessons.wordOrder.tapWordsHint}
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {picked.map((i) => (
                <Chip
                  key={`p-${i}`}
                  text={chips[i]}
                  onClick={() => moveToBank(i)}
                  variant="picked"
                  disabled={revealed}
                />
              ))}
            </div>
          )}
        </div>

        {/* Word bank */}
        <div className="flex flex-wrap gap-1.5">
          {bank.map((i) => (
            <Chip
              key={`b-${i}`}
              text={chips[i]}
              onClick={() => moveToPicked(i)}
              variant="bank"
              disabled={revealed}
            />
          ))}
        </div>

        {revealed && (
          <div
            className={cn(
              "rounded-md border p-3 text-sm",
              ok
                ? "border-emerald-500/40 bg-emerald-500/5"
                : "border-rose-500/40 bg-rose-500/5"
            )}
          >
            <div className="flex items-center gap-2 font-semibold">
              {ok ? (
                <Check className="h-4 w-4 text-emerald-500" />
              ) : (
                <XIcon className="h-4 w-4 text-rose-500" />
              )}
              {ok ? t.lessons.wordOrder.correct : t.lessons.wordOrder.wrong}
            </div>
            {!ok && (
              <p className="mt-1 text-xs">
                <span className="text-muted-foreground">
                  {t.lessons.wordOrder.expected}:{" "}
                </span>
                <span className="font-mono">{item.correct}</span>
              </p>
            )}
            <p className="mt-2 inline-flex items-start gap-1 text-xs text-muted-foreground">
              <Lightbulb className="mt-0.5 h-3 w-3" />
              {item.rule}
            </p>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={reset}
            disabled={picked.length === 0 || revealed}
          >
            <Undo2 className="h-3.5 w-3.5" />
            {t.lessons.wordOrder.reset}
          </Button>
          {!revealed ? (
            <Button onClick={() => setRevealed(true)} disabled={bank.length > 0}>
              <Check className="h-4 w-4" />
              {t.lessons.wordOrder.check}
            </Button>
          ) : (
            <Button onClick={() => onResult(ok, userSentence)}>{t.lessons.wordOrder.next}</Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function Chip({
  text,
  onClick,
  variant,
  disabled,
}: {
  text: string;
  onClick: () => void;
  variant: "bank" | "picked";
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
        variant === "bank"
          ? "border-input bg-background hover:border-primary/40 hover:bg-accent/40"
          : "border-primary/40 bg-primary/10 hover:bg-primary/20",
        disabled && "cursor-default opacity-70"
      )}
    >
      {text}
    </button>
  );
}

function Badge({ level }: { level: CefrLevel }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
        CEFR_LEVEL_COLORS[level]
      )}
    >
      {level}
    </span>
  );
}

function tokenizeSentence(s: string): string[] {
  // Split on whitespace, keep punctuation attached to the preceding word.
  return s.trim().split(/\s+/);
}

function shuffle<T>(arr: T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
