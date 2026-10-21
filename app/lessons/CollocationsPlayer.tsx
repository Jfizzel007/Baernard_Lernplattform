"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  X as XIcon,
  Sparkles,
  Lightbulb,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import {
  collocationsForLevel,
  COLLOCATION_CATEGORY_LABELS_DE,
  COLLOCATION_CATEGORY_LABELS_EN,
  type Collocation,
} from "@/lib/grammar/collocations";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn, shuffle } from "@/lib/utils";

interface Props {
  level: CefrLevel;
  onBack: () => void;
}

type Mode = "study" | "drill";

const BATCH_SIZE = 8;

function normalize(s: string): string {
  return s.toLowerCase().trim().replace(/\s+/g, " ");
}

export function CollocationsPlayer({ level, onBack }: Props) {
  const t = useT();
  const language = useUserStore((s) => s.language);
  const [mode, setMode] = useState<Mode>("study");
  const all = useMemo(() => collocationsForLevel(level), [level]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
          {t.lessons.sets.back}
        </Button>
        <div className="inline-flex items-center rounded-md border border-input bg-background p-0.5 text-xs font-semibold">
          <button
            onClick={() => setMode("study")}
            className={cn(
              "rounded px-3 py-1 transition-colors",
              mode === "study"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            )}
          >
            {t.lessons.collocations.modeStudy}
          </button>
          <button
            onClick={() => setMode("drill")}
            className={cn(
              "rounded px-3 py-1 transition-colors",
              mode === "drill"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            )}
          >
            {t.lessons.collocations.modeDrill}
          </button>
        </div>
      </div>

      {mode === "study" ? (
        <StudyTable items={all} language={language} />
      ) : (
        <DrillSession items={all} />
      )}
    </div>
  );
}

function StudyTable({
  items,
  language,
}: {
  items: Collocation[];
  language: "de" | "en";
}) {
  const t = useT();
  const [filter, setFilter] = useState("");

  const labels =
    language === "de"
      ? COLLOCATION_CATEGORY_LABELS_DE
      : COLLOCATION_CATEGORY_LABELS_EN;

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return items;
    return items.filter((c) =>
      [c.correct, c.pitfall, c.germanExplanation, labels[c.category]]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [filter, items, labels]);

  return (
    <div className="space-y-3">
      <Input
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder={t.lessons.collocations.searchPlaceholder}
        aria-label={t.a11y.searchCollocations}
      />
      {filtered.length === 0 ? (
        <p className="rounded-md border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
          {t.lessons.collocations.noMatch}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((c, i) => (
            <Card key={i} className="neon-card">
              <CardContent className="space-y-2 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-semibold">{c.correct}</span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "h-5 text-[10px]",
                      CEFR_LEVEL_COLORS[c.cefrLevel]
                    )}
                  >
                    {c.cefrLevel}
                  </Badge>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  <span className="rounded-sm bg-rose-500/10 px-1.5 py-0.5 text-rose-700 line-through dark:text-rose-300">
                    {c.pitfall}
                  </span>
                  <span className="ml-2">{labels[c.category]}</span>
                </div>
                <p className="text-xs">{c.germanExplanation}</p>
                <p className="text-xs italic text-muted-foreground">"{c.example}"</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function DrillSession({ items }: { items: Collocation[] }) {
  const t = useT();
  const [batch, setBatch] = useState<Collocation[]>([]);
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);

  // Initial batch.
  useEffect(() => {
    if (batch.length === 0 && items.length > 0) {
      setBatch(
        shuffle(items).slice(0, BATCH_SIZE)
      );
    }
  }, [items, batch.length]);

  if (batch.length === 0) {
    return (
      <Card className="neon-card">
        <CardContent className="pt-6 text-sm text-muted-foreground">
          {t.lessons.collocations.empty}
        </CardContent>
      </Card>
    );
  }

  if (index >= batch.length) {
    const correct = results.filter(Boolean).length;
    return (
      <Card className="neon-card">
        <CardContent className="space-y-3 pt-6">
          <div className="text-2xl font-semibold">
            {correct} / {results.length} {t.lessons.collocations.correct}
          </div>
          <Button
            onClick={() => {
              setBatch(
                shuffle(items).slice(0, BATCH_SIZE)
              );
              setIndex(0);
              setTyped("");
              setRevealed(false);
              setResults([]);
            }}
          >
            <Sparkles className="h-4 w-4" />
            {t.lessons.collocations.newBatch}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const current = batch[index];
  // The drill: we hide ONE word in the collocation (the load-bearing word —
  // typically the verb or preposition). For "make a decision" → "___ a decision".
  const { masked, expected } = maskCollocation(current);
  const ok = normalize(typed) === normalize(expected);

  const check = () => {
    // Mirror the disabled Check button so Enter on an empty field is a no-op.
    if (!typed.trim()) return;
    setRevealed(true);
    setResults((r) => [...r, ok]);
    useUserStore.getState().trackGoal("grammar", 1);
  };

  const next = () => {
    setIndex((i) => i + 1);
    setTyped("");
    setRevealed(false);
  };

  return (
    <Card className="neon-card">
      <CardHeader>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {index + 1} / {batch.length}
          </span>
          <Badge
            variant="outline"
            className={cn("h-5 text-[10px]", CEFR_LEVEL_COLORS[current.cefrLevel])}
          >
            {current.cefrLevel}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <p className="text-sm text-muted-foreground">{current.germanExplanation}</p>
          <div className="mt-3 text-2xl font-semibold tracking-tight">{masked}</div>
        </div>

        <Input
          autoFocus
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (!revealed) check();
              else next();
            }
          }}
          disabled={revealed}
          aria-label={t.a11y.answerField}
          className={cn(
            "text-center text-lg",
            revealed && (ok ? "border-emerald-500/60" : "border-rose-500/60")
          )}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={t.lessons.collocations.fillBlank}
        />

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
              <span className="text-base">{current.correct}</span>
            </div>
            {!ok && (
              <p className="mt-1 text-xs text-muted-foreground">
                <Lightbulb className="mr-1 inline h-3 w-3" />
                {t.lessons.collocations.commonPitfall}: <span className="italic">{current.pitfall}</span>
              </p>
            )}
            <p className="mt-1.5 text-xs italic">"{current.example}"</p>
          </div>
        )}

        <div className="flex justify-end gap-2">
          {!revealed ? (
            <Button onClick={check} disabled={!typed.trim()}>
              {t.lessons.collocations.check}
            </Button>
          ) : (
            <Button onClick={next}>{t.lessons.collocations.next}</Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Pick the most "load-bearing" word in a collocation and replace it with ___.
 * For verb-noun: hide the verb (make/do/take/have are the typical pitfall).
 * For verb-prep / noun-prep / adj-prep: hide the preposition.
 * For adj-noun: hide the adjective (intensifier choice is the trap).
 */
function maskCollocation(c: Collocation): { masked: string; expected: string } {
  const words = c.correct.split(/\s+/);
  let targetIdx: number;
  switch (c.category) {
    case "verb-noun":
      targetIdx = 0;
      break;
    case "adj-noun":
      targetIdx = 0;
      break;
    case "verb-prep":
    case "noun-prep":
    case "adj-prep":
      // Hide the last short word that isn't an article — usually the prep.
      targetIdx = words.length - 1;
      // …unless the last token is "somebody" / "something" — then the
      // preceding word is the preposition.
      if (/^(somebody|something|someone|sb|sth)$/i.test(words[targetIdx])) {
        targetIdx = Math.max(0, targetIdx - 1);
      }
      break;
  }
  const expected = words[targetIdx];
  const masked = words
    .map((w, i) => (i === targetIdx ? "___" : w))
    .join(" ");
  return { masked, expected };
}
