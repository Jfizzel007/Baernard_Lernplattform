"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Loader2,
  GraduationCap,
  Trophy,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { useT } from "@/lib/i18n";
import { CEFR_LEVELS, CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { LIMITS } from "@/lib/api/limits";
import { cn } from "@/lib/utils";

// Mirror of lib/ai/prompts/levelTestPrompts.ts types (kept narrow for the client).
type Item =
  | {
      kind: "vocab_translate";
      prompt: string;
      source: string;
      expected: string;
      acceptable?: string[];
      direction: "en_to_native" | "native_to_en";
    }
  | {
      kind: "cloze";
      prompt: string;
      expected: string;
      acceptable?: string[];
      translation: string;
    }
  | {
      kind: "multiple_choice";
      prompt: string;
      options: string[];
      expectedIndex: number;
      explanation: string;
    }
  | {
      kind: "sentence_order";
      prompt: string;
      shuffled: string[];
      expected: string;
    };

interface TestContent {
  cefrLevel: CefrLevel;
  items: Item[];
}

interface TestRecord {
  id: string;
  content: TestContent;
}

interface ItemResult {
  index: number;
  correct: boolean;
  userAnswer: string;
  expected: string;
  feedback: string;
  // multiple_choice only: chosen option (null = skipped) and the correct one.
  choice?: { chosen: number | null; expected: number };
}

interface Grade {
  perItem: ItemResult[];
  score: number;
  passed: boolean;
  // Fixed on the server; shown instead of anything stored with the test.
  passThreshold: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
}

interface Achievement {
  cefrLevel: string;
  score: number;
  passedAt: string;
}

interface Props {
  onBack: () => void;
  onDrillWeaknesses?: (words: string[], headline?: string) => void;
}

const NEXT_LEVEL: Record<CefrLevel, CefrLevel | null> = {
  A1: "A2",
  A2: "B1",
  B1: "B2",
  B2: "C1",
  C1: "C2",
  C2: null,
};

export function LevelTestPlayer({ onBack, onDrillWeaknesses }: Props) {
  const t = useT();
  const { toast } = useToast();
  const [stage, setStage] = useState<"choose" | "intro" | "play" | "result">("choose");
  const [chosenLevel, setChosenLevel] = useState<CefrLevel | null>(null);
  const [test, setTest] = useState<TestRecord | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [grading, setGrading] = useState(false);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);

  useEffect(() => {
    fetch("/api/achievements")
      .then((r) => r.json())
      .then((d) => setAchievements(d.achievements ?? []))
      .catch(() => setAchievements([]));
  }, [grade]); // refresh after a successful grade

  const start = (level: CefrLevel) => {
    setChosenLevel(level);
    setStage("intro");
    setTest(null);
    setAnswers([]);
    setIndex(0);
    setGrade(null);
  };

  const generate = async () => {
    if (!chosenLevel) return;
    setGenerating(true);
    try {
      const res = await fetch("/api/level-test", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ level: chosenLevel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setTest(data.test as TestRecord);
      setAnswers(new Array((data.test.content as TestContent).items.length).fill(""));
      setStage("play");
    } catch (err) {
      toast({
        variant: "error",
        title: "Test generation failed",
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setGenerating(false);
    }
  };

  const submit = async () => {
    if (!test) return;
    if (!confirm(t.levelTest.confirmSubmit)) return;
    setGrading(true);
    try {
      const res = await fetch(`/api/level-test/${test.id}/grade`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Grading failed");
      setGrade(data.grade as Grade);
      setStage("result");
    } catch (err) {
      toast({
        variant: "error",
        title: "Grading failed",
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setGrading(false);
    }
  };

  const restart = () => {
    setTest(null);
    setAnswers([]);
    setIndex(0);
    setGrade(null);
    setStage("choose");
    setChosenLevel(null);
  };

  // ─── Stage: choose level ─────────────────────────────────────────────────
  if (stage === "choose") {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
          {t.levelTest.backToOverview}
        </Button>
        <Card className="neon-card">
          <CardHeader>
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 text-white">
              <GraduationCap className="h-4 w-4" />
            </div>
            <CardTitle className="mt-3">{t.levelTest.chooseLevel}</CardTitle>
            <CardDescription>{t.levelTest.cardDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
              {CEFR_LEVELS.map((lvl) => {
                const passed = achievements.find((a) => a.cefrLevel === lvl);
                return (
                  <button
                    key={lvl}
                    onClick={() => start(lvl)}
                    className={cn(
                      "group flex items-center justify-between rounded-lg border p-4 text-left transition-all",
                      "hover:border-primary/40 hover:bg-accent/30",
                      passed && "border-amber-400/40 bg-amber-500/5"
                    )}
                  >
                    <div>
                      <div className="text-lg font-semibold">{lvl}</div>
                      {passed && (
                        <div className="mt-0.5 flex items-center gap-1 text-[10px] text-amber-700 dark:text-amber-300">
                          <Trophy className="h-3 w-3" />
                          {Math.round(passed.score * 100)}%
                        </div>
                      )}
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        CEFR_LEVEL_COLORS[lvl]
                      )}
                    >
                      {lvl}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ─── Stage: intro / generate ──────────────────────────────────────────────
  if (stage === "intro" && chosenLevel) {
    const existing = achievements.find((a) => a.cefrLevel === chosenLevel);
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => setStage("choose")}>
          <ArrowLeft className="h-4 w-4" />
          {t.levelTest.backToOverview}
        </Button>
        <Card className="neon-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>{t.levelTest.cardTitle}</CardTitle>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                  CEFR_LEVEL_COLORS[chosenLevel]
                )}
              >
                {chosenLevel}
              </span>
            </div>
            <CardDescription>{t.levelTest.intro(chosenLevel)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {existing && (
              <p className="rounded-md border border-amber-400/30 bg-amber-500/5 p-3 text-xs text-amber-800 dark:text-amber-200">
                {t.levelTest.alreadyPassed(chosenLevel, existing.score)}
              </p>
            )}
            <Button onClick={generate} disabled={generating} className="w-full">
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.levelTest.generating}
                </>
              ) : (
                <>
                  <GraduationCap className="h-4 w-4" />
                  {t.levelTest.generate}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ─── Stage: play ─────────────────────────────────────────────────────────
  if (stage === "play" && test) {
    const items = test.content.items;
    const current = items[index];
    const answeredCount = answers.filter((a) => a.trim().length > 0).length;
    const lastIndex = items.length - 1;

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-semibold",
              CEFR_LEVEL_COLORS[test.content.cefrLevel]
            )}
          >
            {test.content.cefrLevel}
          </span>
          <span className="text-xs text-muted-foreground">
            {t.levelTest.progress(answeredCount, items.length)}
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${((index + 1) / items.length) * 100}%` }}
          />
        </div>

        <Card className="neon-card">
          <CardHeader>
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t.levelTest.item(index + 1, items.length)}
            </div>
            <CardTitle className="mt-2 text-base font-medium leading-relaxed">
              {current.prompt}
            </CardTitle>
            {current.kind === "cloze" && (
              <CardDescription className="text-xs italic">
                {current.translation}
              </CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <ItemEditor
              item={current}
              value={answers[index] ?? ""}
              onChange={(v) =>
                setAnswers((prev) => {
                  const next = [...prev];
                  next[index] = v;
                  return next;
                })
              }
              t={t}
            />
          </CardContent>
        </Card>

        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
          >
            <ChevronLeft className="h-4 w-4" />
            {t.levelTest.previous}
          </Button>
          {index === lastIndex ? (
            <Button onClick={submit} disabled={grading}>
              {grading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.levelTest.submitting}
                </>
              ) : (
                t.levelTest.submit
              )}
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => setIndex((i) => Math.min(lastIndex, i + 1))}
            >
              {t.levelTest.next}
              <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    );
  }

  // ─── Stage: result ───────────────────────────────────────────────────────
  if (stage === "result" && grade && test) {
    const level = test.content.cefrLevel;
    const next = NEXT_LEVEL[level];
    const passedThisRun = grade.passed;

    // Extract ENGLISH words from wrong vocab/cloze items for the weakness drill.
    //
    // Critical correctness note: the cloze generator expects English focus words.
    // For vocab_translate items, the `expected` field language depends on
    // direction:
    //   - native_to_en → expected is English ✓ (use it)
    //   - en_to_native → expected is German ✗ (skip — would give the cloze
    //                                          generator German lemmas, which
    //                                          produces broken exercises that
    //                                          fail at submit time)
    // For cloze items the expected is always the English fill-in, so always safe.
    const ENGLISH_WORD_RE = /^[a-z][a-z'\s-]*$/i;
    const drillWords = grade.perItem
      .filter((r) => !r.correct)
      .map((r) => ({ result: r, item: test.content.items[r.index] }))
      .filter(({ item }) => {
        if (!item) return false;
        if (item.kind === "cloze") return true;
        if (item.kind === "vocab_translate") {
          return item.direction === "native_to_en";
        }
        return false;
      })
      .map(({ result }) => result.expected.trim().toLowerCase())
      .filter((w) => w.length > 0 && w.split(/\s+/).length <= 3)
      // Belt-and-braces: drop anything that contains non-Latin characters,
      // covers cases where the LLM stored expected with German umlauts.
      .filter((w) => ENGLISH_WORD_RE.test(w))
      .filter((w, i, arr) => arr.indexOf(w) === i)
      .slice(0, 8);
    return (
      <div className="space-y-4">
        <Card
          className={cn(
            "neon-card",
            passedThisRun ? "border-emerald-500/50" : "border-rose-400/40"
          )}
        >
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t.levelTest.resultTitle} · {level}
                </div>
                <CardTitle className="mt-1 text-3xl">
                  {passedThisRun ? t.levelTest.passed : t.levelTest.failed}
                </CardTitle>
                <CardDescription className="mt-1">
                  {t.levelTest.yourScore(grade.score)}{" "}
                  <span className="text-xs">
                    {t.levelTest.threshold(grade.passThreshold)}
                  </span>
                </CardDescription>
              </div>
              <ScoreDial score={grade.score} />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {passedThisRun ? (
              <div className="flex items-center gap-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-200">
                {/* Excited bear with arms up — earned this celebration. */}
                <div className="relative hidden h-24 w-24 shrink-0 sm:block">
                  <Image
                    src="/mascot/bear-excited.png"
                    alt=""
                    fill
                    sizes="96px"
                    className="object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
                  />
                </div>
                <div className="flex-1">
                  <div className="font-semibold">
                    {t.levelTest.achievementUnlocked(level)}
                  </div>
                  {next && (
                    <div className="mt-0.5 text-xs opacity-80">
                      {t.levelTest.nextLevelHint(next)}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-4 rounded-lg border border-rose-400/30 bg-rose-500/5 p-3 text-sm text-rose-700 dark:text-rose-200">
                {/* Sad bear — empathetic, never blaming. */}
                <div className="relative hidden h-24 w-24 shrink-0 sm:block">
                  <Image
                    src="/mascot/bear-sad.png"
                    alt=""
                    fill
                    sizes="96px"
                    className="object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
                  />
                </div>
                <div className="flex-1">
                  <div className="font-semibold">{t.levelTest.failed}</div>
                  <div className="mt-0.5 text-xs opacity-80">
                    {t.levelTest.threshold(grade.passThreshold)}
                  </div>
                </div>
              </div>
            )}
            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t.levelTest.summaryLabel}
              </div>
              <p className="text-sm">{grade.summary}</p>
            </div>
            {grade.strengths.length > 0 && (
              <div>
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                  {t.levelTest.strengthsLabel}
                </div>
                <ul className="space-y-0.5 text-sm">
                  {grade.strengths.map((s, i) => (
                    <li key={i} className="flex gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {grade.weaknesses.length > 0 && (
              <div>
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-rose-700 dark:text-rose-300">
                  {t.levelTest.weaknessesLabel}
                </div>
                <ul className="space-y-0.5 text-sm">
                  {grade.weaknesses.map((w, i) => (
                    <li key={i} className="flex gap-2">
                      <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                      {w}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {drillWords.length > 0 && onDrillWeaknesses && (
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
                <div className="text-sm font-semibold">
                  {t.weaknessDrill.title}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t.weaknessDrill.description(drillWords.length)}
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {drillWords.map((w) => (
                    <span
                      key={w}
                      className="rounded-full border border-rose-300/50 bg-rose-500/5 px-2 py-0.5 text-[10px] font-medium text-rose-700 dark:text-rose-300"
                    >
                      {w}
                    </span>
                  ))}
                </div>
                <Button
                  size="sm"
                  className="mt-3"
                  onClick={() =>
                    onDrillWeaknesses(drillWords, t.weaknessDrill.title)
                  }
                >
                  {t.weaknessDrill.button}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <details className="rounded-lg border bg-card/40 p-3 text-sm">
          <summary className="cursor-pointer font-medium">
            {t.levelTest.perItemLabel}
          </summary>
          <div className="mt-3 space-y-2">
            {grade.perItem.map((r) => (
              <div
                key={r.index}
                className={cn(
                  "rounded-md border p-2 text-xs",
                  r.correct
                    ? "border-emerald-500/30 bg-emerald-500/5"
                    : "border-rose-400/30 bg-rose-500/5"
                )}
              >
                <div className="flex items-center gap-2">
                  {r.correct ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <X className="h-3.5 w-3.5 text-rose-500" />
                  )}
                  <Badge variant="outline" className="h-4 text-[9px]">
                    #{r.index + 1}
                  </Badge>
                  <span className="text-muted-foreground">{t.levelTest.yourAnswerLabel}</span>
                  <span className="font-medium">
                    {reviewText(r.userAnswer, r.choice?.chosen) || "—"}
                  </span>
                  {!r.correct && r.expected !== "" && (
                    <>
                      <span className="text-muted-foreground">·</span>
                      <span className="text-muted-foreground">
                        {t.levelTest.expectedLabel}
                      </span>
                      <span className="font-medium text-emerald-600 dark:text-emerald-300">
                        {reviewText(r.expected, r.choice?.expected)}
                      </span>
                    </>
                  )}
                </div>
                <p className="mt-1 text-muted-foreground">{r.feedback}</p>
              </div>
            ))}
          </div>
        </details>

        <div className="flex gap-2">
          <Button variant="outline" onClick={restart}>
            {t.levelTest.tryAgain}
          </Button>
          <Button onClick={onBack}>{t.levelTest.backToOverview}</Button>
        </div>
      </div>
    );
  }

  return null;
}

// ─────────────────────────────────────────────────────────────────────────────

/** Letter shown on a multiple-choice option button (0 → "A"). */
function optionLabel(i: number): string {
  return String.fromCharCode(65 + i);
}

/** Review text: "B) goes" for a multiple-choice option, the text otherwise. */
function reviewText(text: string, option: number | null | undefined): string {
  return typeof option === "number" && text ? `${optionLabel(option)}) ${text}` : text;
}

interface ItemEditorProps {
  item: Item;
  value: string;
  onChange: (v: string) => void;
  t: ReturnType<typeof useT>;
}

function ItemEditor({ item, value, onChange, t }: ItemEditorProps) {
  if (item.kind === "vocab_translate" || item.kind === "cloze") {
    return (
      <Input
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t.levelTest.typeAnswer}
        aria-label={t.a11y.answerField}
        maxLength={LIMITS.answer}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
      />
    );
  }
  if (item.kind === "multiple_choice") {
    return (
      <div className="space-y-2">
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {t.levelTest.pickOne}
        </div>
        {item.options.map((opt, i) => {
          const selected = value === String(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => onChange(String(i))}
              className={cn(
                "flex w-full items-center gap-2 rounded-lg border p-3 text-left text-sm transition-colors",
                selected
                  ? "border-primary bg-primary/10"
                  : "border-border hover:border-primary/40 hover:bg-accent/30"
              )}
            >
              <span
                className={cn(
                  "grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-semibold",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-muted-foreground/40 text-muted-foreground"
                )}
              >
                {optionLabel(i)}
              </span>
              {opt}
            </button>
          );
        })}
      </div>
    );
  }
  if (item.kind === "sentence_order") {
    return <SentenceOrderEditor item={item} value={value} onChange={onChange} t={t} />;
  }
  return null;
}

function SentenceOrderEditor({
  item,
  value,
  onChange,
  t,
}: {
  item: Extract<Item, { kind: "sentence_order" }>;
  value: string;
  onChange: (v: string) => void;
  t: ReturnType<typeof useT>;
}) {
  const picked = value ? value.split(" ").filter(Boolean) : [];
  const remaining = (() => {
    const used = new Map<string, number>();
    picked.forEach((w) => used.set(w.toLowerCase(), (used.get(w.toLowerCase()) ?? 0) + 1));
    const out: string[] = [];
    for (const w of item.shuffled) {
      const k = w.toLowerCase();
      const u = used.get(k) ?? 0;
      if (u > 0) used.set(k, u - 1);
      else out.push(w);
    }
    return out;
  })();

  const addWord = (w: string) => {
    onChange((picked.length === 0 ? w : `${value} ${w}`).trim());
  };
  const reset = () => onChange("");

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">{t.levelTest.reorderHint}</p>
      <div className="min-h-[44px] rounded-lg border border-dashed border-input bg-muted/20 p-2 text-sm">
        {picked.length === 0 ? (
          <span className="text-muted-foreground">…</span>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {picked.map((w, i) => (
              <span
                key={i}
                className="rounded-md border bg-card px-2 py-0.5 font-medium"
              >
                {w}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {remaining.map((w, i) => (
          <button
            key={i}
            type="button"
            onClick={() => addWord(w)}
            className="rounded-md border bg-background px-2.5 py-1 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-primary/5"
          >
            {w}
          </button>
        ))}
      </div>
      {picked.length > 0 && (
        <Button variant="ghost" size="sm" onClick={reset}>
          {t.levelTest.reorderReset}
        </Button>
      )}
    </div>
  );
}

function ScoreDial({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  return (
    <div
      className="grid h-14 w-14 shrink-0 place-items-center rounded-full text-sm font-semibold"
      style={{
        background: `conic-gradient(hsl(var(--primary)) ${Math.round(score * 360)}deg, hsl(var(--muted)) 0)`,
      }}
    >
      <div className="m-1 grid h-12 w-12 place-items-center rounded-full bg-card">
        {pct}
      </div>
    </div>
  );
}
