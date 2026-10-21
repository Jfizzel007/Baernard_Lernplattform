"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  X as XIcon,
  Sparkles,
  Lightbulb,
  Loader2,
  Shuffle,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import {
  irregularVerbsForLevel,
  presentParticiple,
  type IrregularVerb,
} from "@/lib/grammar/irregularVerbs";
import {
  collocationsForLevel,
  type Collocation,
} from "@/lib/grammar/collocations";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn, shuffle } from "@/lib/utils";

interface Props {
  level: CefrLevel;
  onBack: () => void;
}

const ROUND_SIZE = 12;

// ─────────────────────────────────────────────────────────────────────────
// Item types — each one knows how to render itself, accept input, and
// self-grade. The player only orchestrates ordering and progress.
// ─────────────────────────────────────────────────────────────────────────

type DrillItem =
  | { kind: "verb"; verb: IrregularVerb }
  | { kind: "collocation"; coll: Collocation; masked: string; expected: string }
  | { kind: "vocab"; card: VocabCard }
  | { kind: "vocabReverse"; card: VocabCard };

interface VocabCard {
  id: string;
  word: string;
  translation: string;
  definition: string;
  exampleSentence: string;
  cefrLevel: string;
}

const ITEM_KIND_COLORS: Record<DrillItem["kind"], string> = {
  verb: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  collocation: "bg-pink-500/15 text-pink-700 dark:text-pink-300",
  vocab: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300",
  vocabReverse: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
};

const ITEM_KIND_LABELS: Record<DrillItem["kind"], { de: string; en: string }> = {
  verb: { de: "Verb", en: "Verb" },
  collocation: { de: "Kollokation", en: "Collocation" },
  vocab: { de: "Vokabel", en: "Vocabulary" },
  vocabReverse: { de: "Vokabel ↔", en: "Vocab ↔" },
};

function normalize(s: string): string {
  return s.toLowerCase().trim().replace(/[^\p{L}\p{N}\s'/]/gu, "").replace(/\s+/g, " ");
}

/**
 * Mixed drill ("Bunte Runde") — the most research-backed change you can make
 * to a flashcard app: interleaving topic types within one session beats
 * blocking by topic for long-term retention.
 *
 * Pulls a balanced mix of:
 *   - irregular verb conjugations (V2 + V3)
 *   - collocation gap-fills (the trap word)
 *   - vocab recall (word → translation)
 *   - reverse vocab (translation → word, the harder direction)
 *
 * No AI calls — all grading is local string matching, so the round is
 * snappy and free.
 */
export function MixedDrillPlayer({ level, onBack }: Props) {
  const t = useT();
  const language = useUserStore((s) => s.language);

  const [items, setItems] = useState<DrillItem[] | null>(null);
  const [vocabCards, setVocabCards] = useState<VocabCard[] | null>(null);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);

  const verbs = useMemo(() => irregularVerbsForLevel(level), [level]);
  const collocations = useMemo(() => collocationsForLevel(level), [level]);

  // Seed vocab cards once.
  useEffect(() => {
    const fetchCards = (query: string) =>
      fetch(`/api/vocab${query}`)
        .then((r) => r.json())
        .then((d) => (d.cards as VocabCard[]) ?? []);
    // Filter server-side: the unfiltered list is capped at the earliest-due
    // 200, which for most decks are all A1. Fall back to any level if thin.
    fetchCards(`?level=${level}`)
      .then((matching) => (matching.length >= 5 ? matching : fetchCards("")))
      .then(setVocabCards)
      .catch(() => setVocabCards([]));
  }, [level]);

  const buildRound = useMemo(
    () => () => {
      if (vocabCards === null) return null;
      const pool: DrillItem[] = [];

      // ~30% verbs, 25% collocations, 25% vocab, 20% reverse-vocab.
      const targetVerb = Math.round(ROUND_SIZE * 0.3);
      const targetColl = Math.round(ROUND_SIZE * 0.25);
      const targetVocab = Math.round(ROUND_SIZE * 0.25);
      const targetReverse = ROUND_SIZE - targetVerb - targetColl - targetVocab;

      const pickN = <T,>(arr: readonly T[], n: number): T[] =>
        shuffle(arr).slice(0, Math.min(n, arr.length));

      for (const v of pickN(verbs, targetVerb)) pool.push({ kind: "verb", verb: v });
      for (const c of pickN(collocations, targetColl)) {
        const { masked, expected } = maskCollocation(c);
        pool.push({ kind: "collocation", coll: c, masked, expected });
      }
      for (const card of pickN(vocabCards, targetVocab))
        pool.push({ kind: "vocab", card });
      for (const card of pickN(vocabCards, targetReverse))
        pool.push({ kind: "vocabReverse", card });

      // Shuffle the final mix.
      return shuffle(pool);
    },
    [verbs, collocations, vocabCards]
  );

  // Initial round.
  useEffect(() => {
    if (items === null && vocabCards !== null) {
      const round = buildRound();
      if (round) setItems(round);
    }
  }, [items, vocabCards, buildRound]);

  if (vocabCards === null || items === null) {
    return (
      <div className="space-y-4">
        <BackBar onBack={onBack} level={level} />
        <Card className="neon-card">
          <CardContent className="grid place-items-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="space-y-4">
        <BackBar onBack={onBack} level={level} />
        <Card className="neon-card">
          <CardContent className="pt-6 text-sm text-muted-foreground">
            {t.lessons.mixed.empty}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (index >= items.length) {
    const correct = results.filter(Boolean).length;
    return (
      <div className="space-y-4">
        <BackBar onBack={onBack} level={level} />
        <Card className="neon-card">
          <CardContent className="space-y-3 pt-6">
            <div className="text-3xl font-semibold">
              {correct} / {results.length}
            </div>
            <p className="text-sm text-muted-foreground">
              {t.lessons.mixed.summary(correct, results.length)}
            </p>
            <Button
              onClick={() => {
                const next = buildRound();
                if (next) setItems(next);
                setIndex(0);
                setResults([]);
              }}
            >
              <Sparkles className="h-4 w-4" />
              {t.lessons.mixed.newRound}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const current = items[index];

  return (
    <div className="space-y-4">
      <BackBar onBack={onBack} level={level} />
      <Card className="neon-card">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="tabular-nums">
              {index + 1} / {items.length}
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                ITEM_KIND_COLORS[current.kind]
              )}
            >
              {ITEM_KIND_LABELS[current.kind][language]}
            </span>
          </div>
          {/* Progress bar */}
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-pink-500 transition-all"
              style={{ width: `${(index / items.length) * 100}%` }}
            />
          </div>
        </CardHeader>
        <CardContent>
          <DrillCard
            item={current}
            onResult={(ok) => {
              setResults((r) => [...r, ok]);
              // Each item ticks the matching daily-goal counter.
              const kind = current.kind;
              const goal =
                kind === "verb"
                  ? "verbs"
                  : kind === "collocation"
                    ? "grammar"
                    : "vocab";
              useUserStore.getState().trackGoal(goal, 1);
              setIndex((i) => i + 1);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function BackBar({ onBack, level }: { onBack: () => void; level: CefrLevel }) {
  const t = useT();
  return (
    <div className="flex items-center justify-between">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="h-4 w-4" />
        {t.lessons.sets.back}
      </Button>
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          <Shuffle className="h-3 w-3" />
          {t.lessons.mixed.title}
        </span>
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
  );
}

// ─────────────────────────────────────────────────────────────────────────
// One-card renderer that handles all 4 drill kinds.
// ─────────────────────────────────────────────────────────────────────────

function DrillCard({
  item,
  onResult,
}: {
  item: DrillItem;
  onResult: (correct: boolean) => void;
}) {
  const t = useT();
  const language = useUserStore((s) => s.language);
  const [typed, setTyped] = useState("");
  const [typed2, setTyped2] = useState("");
  const [revealed, setRevealed] = useState(false);

  // Reset inputs when the item changes.
  useEffect(() => {
    setTyped("");
    setTyped2("");
    setRevealed(false);
  }, [item]);

  if (item.kind === "verb") {
    const v2OK = answerMatches(typed, item.verb.pastSimple);
    const v3OK = answerMatches(typed2, item.verb.pastParticiple);
    const ok = v2OK && v3OK;
    return (
      <div className="space-y-3 text-center">
        <div className="text-xs text-muted-foreground">
          {t.lessons.mixed.verbPrompt}
        </div>
        <div className="text-3xl font-semibold tracking-tight">
          {item.verb.infinitive}
        </div>
        <p className="text-xs text-muted-foreground">{item.verb.germanTranslation}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Past simple (V2)
            </label>
            <Input
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={revealed}
              aria-label={t.a11y.pastSimpleField}
              autoComplete="off"
              spellCheck={false}
              className={cn(
                revealed && (v2OK ? "border-emerald-500/60" : "border-rose-500/60")
              )}
            />
            {revealed && !v2OK && (
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                → {item.verb.pastSimple}
              </p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Past participle (V3)
            </label>
            <Input
              value={typed2}
              onChange={(e) => setTyped2(e.target.value)}
              disabled={revealed}
              aria-label={t.a11y.pastParticipleField}
              autoComplete="off"
              spellCheck={false}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (!revealed) setRevealed(true);
                  else onResult(ok);
                }
              }}
              className={cn(
                revealed && (v3OK ? "border-emerald-500/60" : "border-rose-500/60")
              )}
            />
            {revealed && !v3OK && (
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                → {item.verb.pastParticiple}
              </p>
            )}
          </div>
        </div>
        {revealed && (
          <p className="text-[11px] text-muted-foreground italic">
            -ing: <span className="font-mono">{presentParticiple(item.verb.infinitive.split("/")[0])}</span>
          </p>
        )}
        <div className="flex justify-end gap-2">
          {!revealed ? (
            <Button onClick={() => setRevealed(true)} disabled={!typed.trim() || !typed2.trim()}>
              {t.lessons.mixed.check}
            </Button>
          ) : (
            <Button onClick={() => onResult(ok)}>{t.lessons.mixed.next}</Button>
          )}
        </div>
      </div>
    );
  }

  if (item.kind === "collocation") {
    const ok = normalize(typed) === normalize(item.expected);
    return (
      <div className="space-y-3 text-center">
        <p className="text-sm text-muted-foreground">
          {item.coll.germanExplanation}
        </p>
        <div className="text-2xl font-semibold tracking-tight">{item.masked}</div>
        <Input
          autoFocus
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          disabled={revealed}
          aria-label={t.a11y.answerField}
          autoComplete="off"
          spellCheck={false}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (!revealed) setRevealed(true);
              else onResult(ok);
            }
          }}
          className={cn(
            "text-center text-base",
            revealed && (ok ? "border-emerald-500/60" : "border-rose-500/60")
          )}
        />
        {revealed && (
          <div
            className={cn(
              "rounded-md border p-2.5 text-left text-sm",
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
              {item.coll.correct}
            </div>
            {!ok && (
              <p className="mt-1 inline-flex items-start gap-1 text-xs text-muted-foreground">
                <Lightbulb className="mt-0.5 h-3 w-3" />
                {t.lessons.mixed.collocationPitfall}: <span className="italic">{item.coll.pitfall}</span>
              </p>
            )}
            <p className="mt-1.5 text-xs italic">"{item.coll.example}"</p>
          </div>
        )}
        <div className="flex justify-end gap-2">
          {!revealed ? (
            <Button onClick={() => setRevealed(true)} disabled={!typed.trim()}>
              {t.lessons.mixed.check}
            </Button>
          ) : (
            <Button onClick={() => onResult(ok)}>{t.lessons.mixed.next}</Button>
          )}
        </div>
      </div>
    );
  }

  if (item.kind === "vocab") {
    // Show English word + German hint, prompt for translation (DE).
    const ok = normalize(typed) === normalize(item.card.translation);
    return (
      <div className="space-y-3 text-center">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">
          {t.lessons.mixed.vocabPrompt}
        </p>
        <div className="text-3xl font-semibold tracking-tight">{item.card.word}</div>
        <p className="text-xs italic text-muted-foreground">"{item.card.exampleSentence}"</p>
        <Input
          autoFocus
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          disabled={revealed}
          placeholder={language === "de" ? "Deutsche Übersetzung…" : "German translation…"}
          aria-label={t.a11y.germanTranslationField}
          autoComplete="off"
          spellCheck={false}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (!revealed) setRevealed(true);
              else onResult(ok);
            }
          }}
          className={cn(
            "text-center text-base",
            revealed && (ok ? "border-emerald-500/60" : "border-rose-500/60")
          )}
        />
        {revealed && (
          <p className="text-sm">
            {ok ? "✓ " : "→ "}
            <span className="font-semibold">{item.card.translation}</span>
          </p>
        )}
        <div className="flex justify-end gap-2">
          {!revealed ? (
            <Button onClick={() => setRevealed(true)} disabled={!typed.trim()}>
              {t.lessons.mixed.check}
            </Button>
          ) : (
            <Button onClick={() => onResult(ok)}>{t.lessons.mixed.next}</Button>
          )}
        </div>
      </div>
    );
  }

  // vocabReverse: show German, prompt for English.
  const ok = normalize(typed) === normalize(item.card.word);
  return (
    <div className="space-y-3 text-center">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">
        {t.lessons.mixed.vocabReversePrompt}
      </p>
      <div className="text-3xl font-semibold tracking-tight">{item.card.translation}</div>
      <Input
        autoFocus
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        disabled={revealed}
        placeholder="English…"
        aria-label={t.a11y.englishTranslationField}
        autoComplete="off"
        spellCheck={false}
        autoCapitalize="off"
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (!revealed) setRevealed(true);
            else onResult(ok);
          }
        }}
        className={cn(
          "text-center text-base",
          revealed && (ok ? "border-emerald-500/60" : "border-rose-500/60")
        )}
      />
      {revealed && (
        <p className="text-sm">
          {ok ? "✓ " : "→ "}
          <span className="font-semibold">{item.card.word}</span>
          {!ok && item.card.exampleSentence && (
            <span className="block mt-1 text-xs italic text-muted-foreground">
              "{item.card.exampleSentence}"
            </span>
          )}
        </p>
      )}
      <div className="flex justify-end gap-2">
        {!revealed ? (
          <Button onClick={() => setRevealed(true)} disabled={!typed.trim()}>
            {t.lessons.mixed.check}
          </Button>
        ) : (
          <Button onClick={() => onResult(ok)}>{t.lessons.mixed.next}</Button>
        )}
      </div>
    </div>
  );
}

function answerMatches(user: string, expected: string): boolean {
  const userN = normalize(user);
  const accepted = expected.split("/").map((s) => normalize(s));
  return accepted.includes(userN);
}

function maskCollocation(c: Collocation): { masked: string; expected: string } {
  const words = c.correct.split(/\s+/);
  let targetIdx: number;
  switch (c.category) {
    case "verb-noun":
    case "adj-noun":
      targetIdx = 0;
      break;
    default:
      targetIdx = words.length - 1;
      if (/^(somebody|something|someone|sb|sth)$/i.test(words[targetIdx])) {
        targetIdx = Math.max(0, targetIdx - 1);
      }
  }
  const expected = words[targetIdx];
  const masked = words.map((w, i) => (i === targetIdx ? "___" : w)).join(" ");
  return { masked, expected };
}
