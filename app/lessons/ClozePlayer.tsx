"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, Sparkles, Volume2, Check, X, Plus } from "lucide-react";
import { playBlob, type BlobPlayback } from "@/lib/audio/playBlob";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";

interface ClozeBlank {
  answer: string;
  acceptable?: string[];
  options?: string[];
  hint?: string;
}
interface ClozeSentence {
  text: string;
  blanks: ClozeBlank[];
  translation: string;
}
interface ClozeContent {
  topic: string;
  cefrLevel: CefrLevel;
  sentences: ClozeSentence[];
}
interface ClozeExercise {
  id: string;
  content: ClozeContent;
}
interface BlankResult {
  userAnswer: string;
  correct: boolean;
  expected: string;
  feedback: string;
}
interface GradeResult {
  perBlank: BlankResult[];
  score: number;
  summary: string;
}

interface Props {
  level: CefrLevel;
  onBack: () => void;
  /** Optional list of words to focus the exercise on (used by weakness drill). */
  initialFocusWords?: string[];
  /** Optional headline override (e.g. "Drill: words you missed"). */
  headlineOverride?: string;
  /** Optional grammar topic to drill (title + explanation). */
  grammarFocus?: { title: string; explanation: string };
}

export function ClozePlayer({
  level,
  onBack,
  initialFocusWords,
  headlineOverride,
  grammarFocus,
}: Props) {
  const t = useT();
  const { toast } = useToast();
  const language = useUserStore((s) => s.language);
  const ttsVoice = useUserStore((s) => s.ttsVoice);

  const [topic, setTopic] = useState("");
  const [exercise, setExercise] = useState<ClozeExercise | null>(null);
  const [answers, setAnswers] = useState<string[][]>([]);
  const [generating, setGenerating] = useState(false);
  const [grading, setGrading] = useState(false);
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const [gradeError, setGradeError] = useState<string | null>(null);
  // Multiple-choice mode (default ON for A1, opt-in for higher levels).
  const [multipleChoice, setMultipleChoice] = useState(level === "A1");
  // Focus words "lock" the exercise to a drill — cleared after first reset.
  const [focusWords, setFocusWords] = useState<string[] | undefined>(initialFocusWords);

  // Auto-generate immediately if launched as a drill (focus words OR grammar focus).
  const autoStarted = useRef(false);
  const playbackRef = useRef<BlobPlayback | null>(null);

  // Stop any in-flight TTS playback on unmount so the Blob URL is released.
  useEffect(() => {
    return () => {
      playbackRef.current?.stop();
      playbackRef.current = null;
    };
  }, []);
  useEffect(() => {
    const isDrill =
      (initialFocusWords && initialFocusWords.length > 0) || !!grammarFocus;
    if (isDrill && !autoStarted.current) {
      autoStarted.current = true;
      void generate(initialFocusWords);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const generate = async (focusOverride?: string[]) => {
    setGenerating(true);
    setGrade(null);
    const focus = focusOverride ?? focusWords;
    try {
      const res = await fetch("/api/exercises/cloze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          level,
          topic: topic.trim() || undefined,
          count: focus && focus.length > 0 ? Math.min(Math.max(focus.length, 4), 8) : 5,
          focusWords: focus,
          multipleChoice,
          grammarFocus,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setExercise(data.exercise as ClozeExercise);
      setAnswers(
        (data.exercise.content as ClozeContent).sentences.map((s) =>
          new Array(s.blanks.length).fill("")
        )
      );
    } catch (err) {
      toast({
        variant: "error",
        title: language === "de" ? "Generierung fehlgeschlagen" : "Generation failed",
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setGenerating(false);
    }
  };

  const submit = async () => {
    if (!exercise) return;
    setGrading(true);
    setGradeError(null);
    try {
      const res = await fetch(`/api/exercises/${exercise.id}/grade`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Grading failed");
      setGrade(data.grade as GradeResult);
      // Each cloze sentence counts as one unit for the daily goal. A
      // grammar-focused cloze (drill from GrammarReference) ticks the
      // grammar counter instead of the cloze one.
      const sentenceCount = exercise.content.sentences.length;
      const goalKind = grammarFocus ? "grammar" : "cloze";
      useUserStore.getState().trackGoal(goalKind, sentenceCount);
    } catch (err) {
      // Inline error with retry instead of a fleeting toast — this is the
      // single most user-visible failure point and the user wants to recover.
      setGradeError(err instanceof Error ? err.message : String(err));
    } finally {
      setGrading(false);
    }
  };

  const reset = () => {
    setExercise(null);
    setAnswers([]);
    setGrade(null);
    // After the first round of a drill, allow user to switch to free generation.
    setFocusWords(undefined);
  };

  const playAudio = async (text: string) => {
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, voice: ttsVoice }),
      });
      if (!res.ok) throw new Error("TTS failed");
      const blob = await res.blob();
      playbackRef.current?.stop();
      playbackRef.current = playBlob(blob);
    } catch {
      /* swallow — audio is a nice-to-have */
    }
  };

  const totalCorrect = grade?.perBlank.filter((b) => b.correct).length ?? 0;
  const totalBlanks = grade?.perBlank.length ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
          {t.lessons.sets.back}
        </Button>
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", CEFR_LEVEL_COLORS[level])}>
          {t.lessons.cloze.level(level)}
        </span>
      </div>

      {!exercise && (
        <Card className="neon-card">
          <CardHeader>
            <div className="text-lg font-semibold">{headlineOverride ?? t.lessons.cloze.cardTitle}</div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                {t.lessons.cloze.topicLabel}
              </label>
              <Input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={t.lessons.cloze.topicPlaceholder}
              />
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={multipleChoice}
                onChange={(e) => setMultipleChoice(e.target.checked)}
                className="h-4 w-4 rounded border-input"
              />
              <span>{t.lessons.cloze.multipleChoiceLabel}</span>
            </label>
            <Button onClick={() => generate()} disabled={generating} className="w-full">
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.lessons.cloze.generating}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {t.lessons.cloze.generate}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {exercise && (
        <div className="space-y-4">
          {grade && (
            <Card className="neon-card border-primary/40">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-2xl font-semibold">
                      {totalCorrect === totalBlanks
                        ? t.lessons.cloze.perfectScore
                        : t.lessons.cloze.score(totalCorrect, totalBlanks)}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{grade.summary}</p>
                  </div>
                  <div className="h-12 w-12 shrink-0 rounded-full text-center text-sm font-semibold"
                       style={{
                         background: `conic-gradient(hsl(var(--primary)) ${Math.round(grade.score * 360)}deg, hsl(var(--muted)) 0)`,
                       }}>
                    <div className="m-1 grid h-10 w-10 place-items-center rounded-full bg-card">
                      {Math.round(grade.score * 100)}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="space-y-3">
            {exercise.content.sentences.map((sentence, sIdx) => (
              <ClozeSentenceRow
                key={sIdx}
                sentence={sentence}
                index={sIdx}
                answers={answers[sIdx] ?? []}
                onAnswerChange={(bIdx, value) => {
                  setAnswers((prev) => {
                    const next = prev.map((row) => [...row]);
                    next[sIdx][bIdx] = value;
                    return next;
                  });
                }}
                results={grade?.perBlank.slice(
                  blankOffset(exercise.content.sentences, sIdx),
                  blankOffset(exercise.content.sentences, sIdx) + sentence.blanks.length
                )}
                onPlay={playAudio}
                playAria={t.lessons.cloze.playAria}
                hintLabel={t.lessons.cloze.hintLabel}
                blankLabel={t.lessons.cloze.blank}
                yourLabel={t.lessons.cloze.yourAnswer}
                expectedLabel={t.lessons.cloze.expected}
                translationLabel={t.lessons.cloze.sentenceTranslation}
                disabled={grading || !!grade}
                level={level}
              />
            ))}
          </div>

          {gradeError && !grade && (
            <div className="rounded-lg border border-rose-400/50 bg-rose-500/10 p-3 text-sm">
              <div className="flex items-start gap-2">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <div className="flex-1">
                  <div className="font-semibold text-rose-700 dark:text-rose-300">
                    {t.lessons.cloze.gradeFailedTitle}
                  </div>
                  <p className="mt-0.5 text-xs text-rose-700/80 dark:text-rose-300/80">
                    {t.lessons.cloze.gradeFailedHint}
                  </p>
                  <details className="mt-1 text-[10px] text-muted-foreground">
                    <summary className="cursor-pointer">{t.lessons.cloze.errorDetails}</summary>
                    <p className="mt-1 break-all font-mono">{gradeError}</p>
                  </details>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            {!grade ? (
              <Button onClick={submit} disabled={grading} className="flex-1">
                {grading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t.lessons.cloze.submitting}
                  </>
                ) : gradeError ? (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {t.lessons.cloze.retryGrade}
                  </>
                ) : (
                  t.lessons.cloze.submit
                )}
              </Button>
            ) : (
              <Button onClick={reset} className="flex-1">
                <Sparkles className="h-4 w-4" />
                {t.lessons.cloze.tryAnother}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function blankOffset(sentences: ClozeSentence[], upTo: number): number {
  let offset = 0;
  for (let i = 0; i < upTo; i++) offset += sentences[i].blanks.length;
  return offset;
}

interface RowProps {
  sentence: ClozeSentence;
  index: number;
  answers: string[];
  onAnswerChange: (blankIdx: number, value: string) => void;
  results?: BlankResult[];
  onPlay: (text: string) => void;
  playAria: string;
  hintLabel: string;
  blankLabel: string;
  yourLabel: string;
  expectedLabel: string;
  translationLabel: string;
  disabled?: boolean;
  level: CefrLevel;
}

function ClozeSentenceRow({
  sentence,
  index,
  answers,
  onAnswerChange,
  results,
  onPlay,
  playAria,
  hintLabel,
  blankLabel,
  yourLabel,
  expectedLabel,
  translationLabel,
  disabled,
  level,
}: RowProps) {
  // Render the sentence: split by "___" markers, interleave inputs.
  // Defensive: if the LLM emitted a sentence whose `___` count doesn't match
  // `blanks.length`, we reconcile by trusting `blanks.length` (so the answers
  // array stays in sync with the grader) and padding/truncating `parts`
  // accordingly. Without this, the user could get inputs they can't fill in,
  // or extra inputs that have no corresponding `Blank` and crash on render.
  const rawParts = sentence.text.split("___");
  const expectedBlanks = sentence.blanks.length;
  const parts = (() => {
    const blanksFromText = rawParts.length - 1;
    if (blanksFromText === expectedBlanks) return rawParts;
    if (blanksFromText < expectedBlanks) {
      // Add empty padding parts at the end so we render the missing inputs.
      return [...rawParts, ...new Array(expectedBlanks - blanksFromText).fill("")];
    }
    // Too many `___` in text — collapse extras into the last visible part.
    const head = rawParts.slice(0, expectedBlanks);
    const tail = rawParts.slice(expectedBlanks).join(" ___ ");
    return [...head, tail];
  })();

  return (
    <Card className="neon-card">
      <CardContent className="space-y-3 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {index + 1}
          </div>
          <button
            onClick={() => onPlay(buildSpokenSentence(sentence, answers))}
            className="rounded-full border border-border/70 bg-background p-1.5 text-muted-foreground hover:bg-secondary"
            aria-label={playAria}
            type="button"
          >
            <Volume2 className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-2 text-base leading-relaxed">
          {parts.map((part, i) => (
            <span key={i} className="inline-flex items-baseline gap-1">
              <span>{part}</span>
              {i < parts.length - 1 && sentence.blanks[i] && (
                <BlankInput
                  value={answers[i] ?? ""}
                  blank={sentence.blanks[i]}
                  onChange={(v) => onAnswerChange(i, v)}
                  result={results?.[i]}
                  disabled={disabled}
                  blankLabel={blankLabel}
                />
              )}
            </span>
          ))}
        </div>

        {!results && sentence.blanks.some((b) => b.hint) && (
          <p className="text-xs text-muted-foreground">
            <span className="font-medium">{hintLabel}</span>{" "}
            {sentence.blanks.map((b) => b.hint).filter(Boolean).join(" · ")}
          </p>
        )}

        {results && (
          <div className="space-y-1.5 rounded-md bg-muted/40 p-3 text-xs">
            {results.map((r, i) => (
              <div key={i} className="flex items-start gap-2">
                {r.correct ? (
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                ) : (
                  <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                )}
                <div className="flex-1">
                  <div className="flex flex-wrap items-baseline gap-1">
                    <span className="text-muted-foreground">{yourLabel}</span>
                    <span
                      className={cn(
                        "font-medium",
                        r.correct ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"
                      )}
                    >
                      {r.userAnswer || "—"}
                    </span>
                    {!r.correct && (
                      <>
                        <span className="text-muted-foreground">·</span>
                        <span className="text-muted-foreground">{expectedLabel}</span>
                        <span className="font-medium text-emerald-700 dark:text-emerald-300">
                          {r.expected}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="mt-0.5 text-muted-foreground">{r.feedback}</div>
                  {!r.correct && r.expected && (
                    <SaveBlankWordButton
                      word={r.expected}
                      contextSentence={buildSpokenSentence(sentence, [])}
                      level={level}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs italic text-muted-foreground">
          <span className="font-medium not-italic">{translationLabel}</span>{" "}
          {sentence.translation}
        </p>
      </CardContent>
    </Card>
  );
}

function BlankInput({
  value,
  blank,
  onChange,
  result,
  disabled,
  blankLabel,
}: {
  value: string;
  blank?: ClozeBlank;
  onChange: (v: string) => void;
  result?: BlankResult;
  disabled?: boolean;
  blankLabel: string;
}) {
  // Multiple-choice: render a small dropdown chip instead of a free input.
  if (blank?.options && blank.options.length > 1) {
    return (
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-label={blankLabel}
        className={cn(
          "inline-flex rounded-md border bg-background px-2 py-0.5 text-base font-medium outline-none ring-offset-background transition-colors focus-visible:ring-2 focus-visible:ring-ring",
          result
            ? result.correct
              ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"
              : "border-rose-500/60 bg-rose-500/10 text-rose-700 dark:text-rose-200"
            : "border-input"
        )}
      >
        <option value="">…</option>
        {blank.options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    );
  }

  // Free text: width roughly matches expected answer length.
  const minWidth = Math.max((blank?.answer.length ?? 5) + 2, 6);
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      aria-label={blankLabel}
      className={cn(
        "inline-flex rounded-md border bg-transparent px-2 py-0.5 text-base font-medium outline-none ring-offset-background transition-colors focus-visible:ring-2 focus-visible:ring-ring",
        result
          ? result.correct
            ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"
            : "border-rose-500/60 bg-rose-500/10 text-rose-700 dark:text-rose-200"
          : "border-input"
      )}
      style={{ width: `${minWidth}ch` }}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
    />
  );
}

function buildSpokenSentence(sentence: ClozeSentence, answers: string[]): string {
  const parts = sentence.text.split("___");
  let out = "";
  parts.forEach((part, i) => {
    out += part;
    if (i < parts.length - 1) {
      const fill = answers[i]?.trim() || sentence.blanks[i]?.answer || "blank";
      out += fill;
    }
  });
  return out;
}

function SaveBlankWordButton({
  word,
  contextSentence,
  level,
}: {
  word: string;
  contextSentence: string;
  level: CefrLevel;
}) {
  const t = useT();
  const { toast } = useToast();
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const save = async () => {
    if (state === "saving" || state === "saved") return;
    setState("saving");
    try {
      const res = await fetch("/api/vocab/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ word, contextSentence, level }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setState("saved");
      toast({ variant: "success", title: t.lessons.cloze.savedAsCard(word) });
    } catch (err) {
      setState("error");
      toast({
        variant: "error",
        title: t.lessons.cloze.saveFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  return (
    <button
      type="button"
      onClick={save}
      disabled={state === "saving" || state === "saved"}
      className={cn(
        "mt-1.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide transition-colors",
        state === "saved"
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          : "border-border/70 bg-background text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
      )}
    >
      {state === "saving" ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : state === "saved" ? (
        <Check className="h-3 w-3" />
      ) : (
        <Plus className="h-3 w-3" />
      )}
      {state === "saved" ? t.lessons.cloze.cardSaved : t.lessons.cloze.saveAsCard}
    </button>
  );
}
