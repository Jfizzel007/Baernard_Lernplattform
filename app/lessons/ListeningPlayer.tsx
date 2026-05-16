"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowLeft, Loader2, Sparkles, Volume2, Check, X, Eye, EyeOff, FileText, PenLine } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { useUserStore } from "@/lib/store";
import { AudioControls } from "@/components/shared/AudioControls";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";

interface ListeningQuestion {
  prompt: string;
  expected: string;
  acceptable?: string[];
}
interface ListeningContent {
  cefrLevel: CefrLevel;
  topic: string;
  passage: string;
  translation: string;
  questions: ListeningQuestion[];
}
interface ListeningExercise {
  id: string;
  content: ListeningContent;
}
interface QuestionResult {
  index: number;
  correct: boolean;
  userAnswer: string;
  expected: string;
  feedback: string;
}
interface Grade {
  perQuestion: QuestionResult[];
  score: number;
  summary: string;
}

interface Props {
  level: CefrLevel;
  onBack: () => void;
}

export function ListeningPlayer({ level, onBack }: Props) {
  const t = useT();
  const { toast } = useToast();
  const ttsVoice = useUserStore((s) => s.ttsVoice);
  const ttsSpeed = useUserStore((s) => s.ttsSpeed);
  const ttsAccent = useUserStore((s) => s.ttsAccent);
  const [topic, setTopic] = useState("");
  const [exercise, setExercise] = useState<ListeningExercise | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [grading, setGrading] = useState(false);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<"comprehension" | "dictation">("comprehension");
  const [dictation, setDictation] = useState("");
  const [dictationChecked, setDictationChecked] = useState(false);

  const generate = async () => {
    setGenerating(true);
    setGrade(null);
    setShowTranscript(false);
    try {
      const res = await fetch("/api/exercises/listening", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ level, topic: topic.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setExercise(data.exercise as ListeningExercise);
      setAnswers(
        new Array((data.exercise.content as ListeningContent).questions.length).fill("")
      );
    } catch (err) {
      toast({
        variant: "error",
        title: t.lessons.listening.genFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setGenerating(false);
    }
  };

  const submit = async () => {
    if (!exercise) return;
    setGrading(true);
    try {
      const res = await fetch(`/api/exercises/listening/${exercise.id}/grade`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Grading failed");
      setGrade(data.grade as Grade);
      setShowTranscript(true);
      useUserStore.getState().trackGoal("listening", 1);
    } catch (err) {
      toast({
        variant: "error",
        title: t.lessons.listening.gradeFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setGrading(false);
    }
  };

  const reset = () => {
    setExercise(null);
    setAnswers([]);
    setGrade(null);
    setShowTranscript(false);
  };

  const playingRef = useRef(false); // synchronous double-click guard
  const playPassage = async () => {
    // `setPlaying(true)` doesn't update synchronously, so a fast
    // double-click can fire two TTS requests. The ref blocks the second
    // tap immediately.
    if (!exercise || playing || playingRef.current) return;
    playingRef.current = true;
    setPlaying(true);
    let createdUrl: string | null = null;
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: exercise.content.passage,
          voice: ttsVoice,
          speed: ttsSpeed,
          accent: ttsAccent,
        }),
      });
      if (!res.ok) throw new Error("TTS failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      createdUrl = url;
      const audio = new Audio(url);
      const cleanup = () => {
        URL.revokeObjectURL(url);
        playingRef.current = false;
        setPlaying(false);
      };
      audio.onended = cleanup;
      audio.onerror = cleanup;
      audio.play().catch(cleanup);
    } catch {
      // TTS or audio.play() failed: reset state AND release any blob URL
      // we managed to create before the throw.
      if (createdUrl) URL.revokeObjectURL(createdUrl);
      playingRef.current = false;
      setPlaying(false);
    }
  };

  const totalCorrect = grade?.perQuestion.filter((q) => q.correct).length ?? 0;
  const totalQuestions = grade?.perQuestion.length ?? 0;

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
            <div className="text-lg font-semibold">{t.lessons.listening.cardTitle}</div>
            <p className="text-sm text-muted-foreground">{t.lessons.listening.intro}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                {t.lessons.cloze.topicLabel}
              </label>
              <Input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={t.lessons.listening.topicPlaceholder}
              />
            </div>
            <Button onClick={generate} disabled={generating} className="w-full">
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.lessons.listening.generating}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {t.lessons.listening.generate}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {exercise && (
        <div className="space-y-4">
          <div className="inline-flex items-center rounded-md border border-input bg-background p-0.5 text-xs font-semibold">
            <button
              onClick={() => setMode("comprehension")}
              className={cn(
                "inline-flex items-center gap-1 rounded px-3 py-1 transition-colors",
                mode === "comprehension"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground"
              )}
            >
              <FileText className="h-3 w-3" />
              {t.lessons.listening.modeComprehension}
            </button>
            <button
              onClick={() => setMode("dictation")}
              className={cn(
                "inline-flex items-center gap-1 rounded px-3 py-1 transition-colors",
                mode === "dictation"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground"
              )}
            >
              <PenLine className="h-3 w-3" />
              {t.lessons.listening.modeDictation}
            </button>
          </div>
          <Card className="neon-card">
            <CardContent className="space-y-3 pt-5">
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={playPassage} disabled={playing} size="sm">
                  {playing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                  {t.lessons.listening.play}
                </Button>
                {mode === "comprehension" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowTranscript((v) => !v)}
                  >
                    {showTranscript ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                    {showTranscript ? t.lessons.listening.hideText : t.lessons.listening.showText}
                  </Button>
                )}
                <AudioControls className="ml-auto" />
              </div>
              {showTranscript && (
                <div className="space-y-2 rounded-md bg-muted/40 p-3 text-sm">
                  <p>{exercise.content.passage}</p>
                  <p className="text-xs italic text-muted-foreground">
                    {exercise.content.translation}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {mode === "comprehension" ? (
            <>
              <div className="space-y-3">
                {exercise.content.questions.map((q, i) => {
                  const result = grade?.perQuestion[i];
                  return (
                    <Card key={i} className="neon-card">
                      <CardContent className="space-y-2 pt-5">
                        <div className="flex items-baseline gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            {i + 1}
                          </span>
                          <p className="flex-1 text-sm font-medium">{q.prompt}</p>
                        </div>
                        <Input
                          value={answers[i] ?? ""}
                          onChange={(e) =>
                            setAnswers((prev) => {
                              const next = [...prev];
                              next[i] = e.target.value;
                              return next;
                            })
                          }
                          placeholder={t.lessons.listening.answerPlaceholder}
                          disabled={grading || !!grade}
                          className={cn(
                            result &&
                              (result.correct
                                ? "border-emerald-500/60 bg-emerald-500/10"
                                : "border-rose-500/60 bg-rose-500/10")
                          )}
                        />
                        {result && (
                          <div className="flex items-start gap-1.5 text-xs">
                            {result.correct ? (
                              <Check className="mt-0.5 h-3 w-3 text-emerald-500" />
                            ) : (
                              <X className="mt-0.5 h-3 w-3 text-rose-500" />
                            )}
                            <div>
                              {!result.correct && (
                                <p>
                                  <span className="text-muted-foreground">
                                    {t.lessons.cloze.expected}
                                  </span>{" "}
                                  <span className="font-medium text-emerald-700 dark:text-emerald-300">
                                    {result.expected}
                                  </span>
                                </p>
                              )}
                              <p className="text-muted-foreground">{result.feedback}</p>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {grade && (
                <Card className="neon-card border-primary/40">
                  <CardContent className="pt-5">
                    <div className="text-2xl font-semibold">
                      {t.lessons.cloze.score(totalCorrect, totalQuestions)}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{grade.summary}</p>
                  </CardContent>
                </Card>
              )}

              <div className="flex gap-2">
                {!grade ? (
                  <Button onClick={submit} disabled={grading} className="flex-1">
                    {grading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t.lessons.cloze.submitting}
                      </>
                    ) : (
                      t.lessons.cloze.submit
                    )}
                  </Button>
                ) : (
                  <Button onClick={reset} className="flex-1">
                    <Sparkles className="h-4 w-4" />
                    {t.lessons.listening.tryAnother}
                  </Button>
                )}
              </div>
            </>
          ) : (
            <DictationPanel
              passage={exercise.content.passage}
              value={dictation}
              onChange={setDictation}
              checked={dictationChecked}
              onCheck={() => {
                setDictationChecked(true);
                useUserStore.getState().trackGoal("listening", 1);
              }}
              onReset={() => {
                setDictation("");
                setDictationChecked(false);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Dictation panel: plays the passage, learner types it word-for-word, then
// gets word-level diff feedback. No AI call — just local Levenshtein-ish
// matching tolerant of punctuation and case.
// ─────────────────────────────────────────────────────────────────────────

function DictationPanel({
  passage,
  value,
  onChange,
  checked,
  onCheck,
  onReset,
}: {
  passage: string;
  value: string;
  onChange: (s: string) => void;
  checked: boolean;
  onCheck: () => void;
  onReset: () => void;
}) {
  const t = useT();

  const diff = useMemo(() => {
    if (!checked) return null;
    return diffWords(passage, value);
  }, [checked, passage, value]);

  return (
    <Card className="neon-card">
      <CardContent className="space-y-3 pt-5">
        <div>
          <p className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
            {t.lessons.listening.dictationLabel}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {t.lessons.listening.dictationHint}
          </p>
        </div>
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t.lessons.listening.dictationPlaceholder}
          rows={6}
          className="font-mono text-sm"
          disabled={checked}
        />
        {!checked ? (
          <div className="flex justify-end">
            <Button onClick={onCheck} disabled={!value.trim()}>
              <Check className="h-4 w-4" />
              {t.lessons.listening.dictationCheck}
            </Button>
          </div>
        ) : (
          diff && (
            <div className="space-y-3">
              <div className="rounded-md border border-primary/40 bg-primary/5 p-3">
                <div className="text-2xl font-semibold tabular-nums">
                  {diff.correctCount}/{diff.totalWords}{" "}
                  <span className="text-sm font-normal text-muted-foreground">
                    {t.lessons.listening.dictationScoreSuffix(
                      Math.round((diff.correctCount / Math.max(1, diff.totalWords)) * 100)
                    )}
                  </span>
                </div>
              </div>
              <div className="rounded-md border bg-card/40 p-3 leading-relaxed">
                {diff.tokens.map((tok, i) =>
                  tok.kind === "word" ? (
                    <span
                      key={i}
                      className={cn(
                        "rounded px-0.5",
                        tok.matched
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"
                          : "bg-rose-500/15 text-rose-700 line-through dark:text-rose-200"
                      )}
                      title={!tok.matched ? `${t.lessons.listening.dictationYouTyped}: ${tok.userTyped ?? "—"}` : undefined}
                    >
                      {tok.text}
                    </span>
                  ) : (
                    <span key={i}>{tok.text}</span>
                  )
                )}
              </div>
              <div className="flex justify-end">
                <Button onClick={onReset} variant="outline">
                  <Sparkles className="h-4 w-4" />
                  {t.lessons.listening.dictationRetry}
                </Button>
              </div>
            </div>
          )
        )}
      </CardContent>
    </Card>
  );
}

interface DictationToken {
  kind: "word" | "other";
  text: string;
  matched?: boolean;
  userTyped?: string;
}

function normalizeWord(s: string): string {
  return s.toLowerCase().replace(/[^a-z']/g, "");
}

/**
 * Word-by-word diff: we tokenize the passage preserving punctuation/spaces,
 * then for each word in the passage check if SOME word in the user's text
 * (consumed in order) matches it. Tolerant of small extra/missing words.
 */
function diffWords(passage: string, user: string): {
  tokens: DictationToken[];
  correctCount: number;
  totalWords: number;
} {
  const passageRe = /([a-zA-Z']+)|([^a-zA-Z']+)/g;
  const userWords = (user.match(/[a-zA-Z']+/g) ?? []).map(normalizeWord);
  let userIdx = 0;
  let correctCount = 0;
  let totalWords = 0;
  const tokens: DictationToken[] = [];
  let m: RegExpExecArray | null;
  while ((m = passageRe.exec(passage)) !== null) {
    if (m[1]) {
      const expected = normalizeWord(m[1]);
      totalWords++;
      // Look at the next few user words to see if any matches the expected
      // word; this tolerates the user skipping or inserting one word.
      const window = userWords.slice(userIdx, userIdx + 3);
      const matchOffset = window.indexOf(expected);
      if (matchOffset !== -1) {
        userIdx += matchOffset + 1;
        correctCount++;
        tokens.push({ kind: "word", text: m[1], matched: true });
      } else {
        const userTyped = userWords[userIdx];
        userIdx++;
        tokens.push({ kind: "word", text: m[1], matched: false, userTyped });
      }
    } else if (m[2]) {
      tokens.push({ kind: "other", text: m[2] });
    }
  }
  return { tokens, correctCount, totalWords };
}
