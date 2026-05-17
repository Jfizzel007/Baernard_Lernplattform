"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Loader2, Sparkles, PenLine, Check, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";

interface PromptContent {
  cefrLevel: CefrLevel;
  prompt: string;
  promptTranslation: string;
  minWords: number;
  maxWords: number;
  tipsInNative: string[];
}

interface Exercise {
  id: string;
  content: PromptContent;
}

interface Issue {
  excerpt: string;
  category: "grammar" | "vocabulary" | "spelling" | "style" | "clarity";
  suggestion: string;
  explanation: string;
}

interface Feedback {
  overallScore: number;
  scores: {
    grammar: number;
    vocabulary: number;
    organization: number;
    taskCompletion: number;
  };
  summary: string;
  improvedVersion: string;
  issues: Issue[];
}

interface Props {
  level: CefrLevel;
  onBack: () => void;
}

export function WritingPlayer({ level, onBack }: Props) {
  const t = useT();
  const { toast } = useToast();
  const [topic, setTopic] = useState("");
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [text, setText] = useState("");
  const [generating, setGenerating] = useState(false);
  const [grading, setGrading] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const wordCount = useMemo(
    () => text.trim().split(/\s+/).filter(Boolean).length,
    [text]
  );

  const generate = async () => {
    setGenerating(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/exercises/writing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ level, topic: topic.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setExercise(data.exercise as Exercise);
      setText("");
    } catch (err) {
      toast({
        variant: "error",
        title: t.lessons.writing.genFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setGenerating(false);
    }
  };

  const submit = async () => {
    if (!exercise || !text.trim()) return;
    setGrading(true);
    try {
      const res = await fetch(`/api/exercises/writing/${exercise.id}/grade`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Grading failed");
      setFeedback(data.feedback as Feedback);
      useUserStore.getState().trackGoal("writing", 1);
    } catch (err) {
      toast({
        variant: "error",
        title: t.lessons.writing.gradeFailed,
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setGrading(false);
    }
  };

  const reset = () => {
    setExercise(null);
    setText("");
    setFeedback(null);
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
            <div className="text-lg font-semibold">{t.lessons.writing.cardTitle}</div>
            <p className="text-sm text-muted-foreground">{t.lessons.writing.intro}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                {t.lessons.cloze.topicLabel}
              </label>
              <Input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={t.lessons.writing.topicPlaceholder}
                aria-label={t.a11y.topicField}
              />
            </div>
            <Button onClick={generate} disabled={generating} className="w-full">
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.lessons.writing.generating}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {t.lessons.writing.generate}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {exercise && (
        <div className="space-y-4">
          <Card className="neon-card">
            <CardHeader>
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t.lessons.writing.taskLabel}
              </div>
              <p className="mt-1 text-base font-medium">{exercise.content.prompt}</p>
              <p className="text-xs italic text-muted-foreground">
                {exercise.content.promptTranslation}
              </p>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t.lessons.writing.tipsLabel}
              </div>
              <ul className="space-y-1 text-xs">
                {exercise.content.tipsInNative.map((tip, i) => (
                  <li key={i} className="flex gap-2 text-muted-foreground">
                    <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
                    {tip}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {!feedback && (
            <Card className="neon-card">
              <CardContent className="space-y-3 pt-5">
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={t.lessons.writing.placeholder}
                  aria-label={t.a11y.yourWritingField}
                  rows={10}
                  className="resize-y"
                  disabled={grading}
                />
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {wordCount} {t.lessons.writing.words} ·{" "}
                    {t.lessons.writing.target(exercise.content.minWords, exercise.content.maxWords)}
                  </span>
                  {wordCount < exercise.content.minWords && wordCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-amber-600">
                      <AlertTriangle className="h-3 w-3" />
                      {t.lessons.writing.tooShort}
                    </span>
                  )}
                </div>
                <Button
                  onClick={submit}
                  disabled={grading || wordCount < Math.max(10, exercise.content.minWords / 2)}
                  className="w-full"
                >
                  {grading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t.lessons.writing.grading}
                    </>
                  ) : (
                    <>
                      <PenLine className="h-4 w-4" />
                      {t.lessons.writing.submit}
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}

          {feedback && (
            <div className="space-y-4">
              <Card className="neon-card border-primary/40">
                <CardContent className="space-y-3 pt-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-3xl font-semibold">
                      {Math.round(feedback.overallScore * 100)}%
                    </div>
                    <ScoreDial score={feedback.overallScore} />
                  </div>
                  <p className="text-sm">{feedback.summary}</p>
                  <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                    <ScoreRow label={t.lessons.writing.grammar} value={feedback.scores.grammar} />
                    <ScoreRow label={t.lessons.writing.vocabulary} value={feedback.scores.vocabulary} />
                    <ScoreRow label={t.lessons.writing.organization} value={feedback.scores.organization} />
                    <ScoreRow label={t.lessons.writing.taskCompletion} value={feedback.scores.taskCompletion} />
                  </div>
                </CardContent>
              </Card>

              {feedback.issues.length > 0 && (
                <Card className="neon-card">
                  <CardHeader>
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t.lessons.writing.issuesLabel}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {feedback.issues.map((iss, i) => (
                      <div key={i} className="rounded-md border bg-muted/20 p-2 text-xs">
                        <div className="mb-1 flex items-center gap-1.5">
                          <span className="rounded-full bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-rose-700 dark:text-rose-300">
                            {iss.category}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <div>
                            <span className="rounded bg-rose-100 px-1 text-rose-900 line-through decoration-rose-700/60 dark:bg-rose-500/10 dark:text-rose-200">
                              {iss.excerpt}
                            </span>
                            <span className="mx-1.5 text-muted-foreground">→</span>
                            <span className="rounded bg-emerald-100 px-1 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
                              {iss.suggestion}
                            </span>
                          </div>
                          <p className="text-muted-foreground">{iss.explanation}</p>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              <Card className="neon-card border-emerald-500/30">
                <CardHeader>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                    <Check className="h-3.5 w-3.5" />
                    {t.lessons.writing.improvedLabel}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">
                    {feedback.improvedVersion}
                  </p>
                </CardContent>
              </Card>

              <Button onClick={reset} className="w-full">
                <Sparkles className="h-4 w-4" />
                {t.lessons.writing.tryAnother}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ScoreRow({ label, value }: { label: string; value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div className="rounded-md border bg-card/50 p-2">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5 text-sm font-semibold">{pct}%</div>
    </div>
  );
}

function ScoreDial({ score }: { score: number }) {
  return (
    <div
      className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-xs font-semibold"
      style={{
        background: `conic-gradient(hsl(var(--primary)) ${Math.round(score * 360)}deg, hsl(var(--muted)) 0)`,
      }}
    >
      <div className="m-1 grid h-10 w-10 place-items-center rounded-full bg-card">
        {Math.round(score * 100)}
      </div>
    </div>
  );
}
