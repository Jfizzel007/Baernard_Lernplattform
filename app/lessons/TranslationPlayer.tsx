"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Loader2,
  Sparkles,
  Check,
  X,
  Languages,
  Lightbulb,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";

interface TranslationItem {
  german: string;
  reference: string;
  notes: string;
}

interface TranslationContent {
  cefrLevel: CefrLevel;
  topic: string;
  items: TranslationItem[];
}

interface Exercise {
  id: string;
  content: TranslationContent;
}

interface GradeItem {
  userAnswer: string;
  correct: boolean;
  score: number;
  feedback: string;
  improved?: string;
}

interface Grade {
  perItem: GradeItem[];
  overallScore: number;
  summary: string;
}

interface Props {
  level: CefrLevel;
  onBack: () => void;
}

export function TranslationPlayer({ level, onBack }: Props) {
  const t = useT();
  const { toast } = useToast();
  const [topic, setTopic] = useState("");
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [generating, setGenerating] = useState(false);
  const [grading, setGrading] = useState(false);

  const generate = async () => {
    setGenerating(true);
    setExercise(null);
    setGrade(null);
    try {
      const res = await fetch("/api/exercises/translation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ level, topic: topic.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      const ex = data.exercise as Exercise;
      setExercise(ex);
      setAnswers(new Array(ex.content.items.length).fill(""));
    } catch (err) {
      toast({
        variant: "error",
        title: t.lessons.translation.generateFailed,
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
      const res = await fetch(`/api/exercises/translation/${exercise.id}/grade`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Grading failed");
      setGrade(data.grade as Grade);
      // Each translated sentence counts as one cloze-equivalent unit — a
      // short translation set must not tick off the whole writing goal.
      useUserStore.getState().trackGoal("cloze", exercise.content.items.length);
    } catch (err) {
      toast({
        variant: "error",
        title: t.lessons.translation.gradeFailed,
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
              <div className="grid h-9 w-9 place-items-center rounded-md bg-gradient-to-br from-pink-500 to-rose-500 text-white">
                <Languages className="h-4 w-4" />
              </div>
              <CardTitle>{t.lessons.translation.cardTitle}</CardTitle>
            </div>
            <CardDescription>{t.lessons.translation.intro}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                {t.lessons.cloze.topicLabel}
              </label>
              <Input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={t.lessons.translation.topicPlaceholder}
                aria-label={t.a11y.topicField}
              />
            </div>
            <Button onClick={generate} disabled={generating} className="w-full">
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.lessons.translation.generating}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {t.lessons.translation.generate}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {exercise && !grade && (
        <Card className="neon-card">
          <CardHeader>
            <CardTitle className="text-base">{t.lessons.translation.headline}</CardTitle>
            <CardDescription>{t.lessons.translation.instructions}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {exercise.content.items.map((item, i) => (
              <div key={i} className="rounded-lg border bg-card/40 p-3 space-y-2">
                <div className="text-base font-medium">{item.german}</div>
                <Input
                  value={answers[i] ?? ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    setAnswers((prev) => {
                      const next = [...prev];
                      next[i] = v;
                      return next;
                    });
                  }}
                  placeholder={t.lessons.translation.answerPlaceholder}
                  aria-label={`${t.a11y.translationField} ${i + 1}`}
                  autoComplete="off"
                  spellCheck={false}
                />
                <p className="inline-flex items-start gap-1 text-[11px] text-muted-foreground">
                  <Lightbulb className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>{item.notes}</span>
                </p>
              </div>
            ))}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={reset}>
                {t.lessons.translation.cancel}
              </Button>
              <Button
                onClick={submit}
                disabled={grading || answers.some((a) => !a.trim())}
              >
                {grading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t.lessons.translation.grading}
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    {t.lessons.translation.submit}
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {grade && exercise && (
        <Card className="neon-card">
          <CardHeader>
            <div className="flex items-baseline justify-between gap-2">
              <CardTitle className="text-base">
                {t.lessons.translation.resultsTitle}
              </CardTitle>
              <span className="text-2xl font-semibold">
                {Math.round(grade.overallScore * 100)}%
              </span>
            </div>
            <CardDescription>{grade.summary}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {exercise.content.items.map((item, i) => {
              const r = grade.perItem[i];
              return (
                <div
                  key={i}
                  className={cn(
                    "space-y-1.5 rounded-lg border p-3",
                    r?.correct
                      ? "border-emerald-500/40 bg-emerald-500/5"
                      : r && r.score >= 0.5
                        ? "border-amber-500/40 bg-amber-500/5"
                        : "border-rose-500/40 bg-rose-500/5"
                  )}
                >
                  <div className="text-sm">{item.german}</div>
                  <div className="flex items-start gap-2 text-sm">
                    {r?.correct ? (
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    ) : (
                      <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                    )}
                    <span className="font-mono">{r?.userAnswer || "—"}</span>
                  </div>
                  {r?.improved && r.improved !== r.userAnswer && (
                    <div className="text-xs text-emerald-700 dark:text-emerald-300">
                      → {r.improved}
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground italic">
                    {t.lessons.translation.reference}: {item.reference}
                  </div>
                  {r?.feedback && (
                    <p className="text-xs">💬 {r.feedback}</p>
                  )}
                </div>
              );
            })}
            <div className="flex justify-end">
              <Button onClick={reset}>
                <Sparkles className="h-4 w-4" />
                {t.lessons.translation.tryAnother}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
