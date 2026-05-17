"use client";

import { useState } from "react";
import { ArrowLeft, Loader2, Sparkles, Check, X } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";

interface Question {
  prompt: string;
  expected: string;
  acceptable?: string[];
}
interface Content {
  cefrLevel: CefrLevel;
  topic: string;
  passage: string;
  translation: string;
  questions: Question[];
}
interface Exercise {
  id: string;
  content: Content;
}
interface Result {
  index: number;
  correct: boolean;
  userAnswer: string;
  expected: string;
  feedback: string;
}
interface Grade {
  perQuestion: Result[];
  score: number;
  summary: string;
}

interface Props {
  level: CefrLevel;
  onBack: () => void;
}

export function ReadingPlayer({ level, onBack }: Props) {
  const t = useT();
  const { toast } = useToast();
  const [topic, setTopic] = useState("");
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [grading, setGrading] = useState(false);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [showTranslation, setShowTranslation] = useState(false);

  const generate = async () => {
    setGenerating(true);
    setGrade(null);
    setShowTranslation(false);
    try {
      const res = await fetch("/api/exercises/reading", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ level, topic: topic.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setExercise(data.exercise as Exercise);
      setAnswers(new Array((data.exercise.content as Content).questions.length).fill(""));
    } catch (err) {
      toast({
        variant: "error",
        title: t.lessons.reading.genFailed,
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
      const res = await fetch(`/api/exercises/reading/${exercise.id}/grade`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Grading failed");
      setGrade(data.grade as Grade);
      useUserStore.getState().trackGoal("reading", 1);
    } catch (err) {
      toast({
        variant: "error",
        title: t.lessons.reading.gradeFailed,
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
    setShowTranslation(false);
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
            <div className="text-lg font-semibold">{t.lessons.reading.cardTitle}</div>
            <p className="text-sm text-muted-foreground">{t.lessons.reading.intro}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                {t.lessons.cloze.topicLabel}
              </label>
              <Input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={t.lessons.reading.topicPlaceholder}
                aria-label={t.a11y.topicField}
              />
            </div>
            <Button onClick={generate} disabled={generating} className="w-full">
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.lessons.reading.generating}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  {t.lessons.reading.generate}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {exercise && (
        <div className="space-y-4">
          <Card className="neon-card">
            <CardContent className="space-y-3 pt-5">
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {exercise.content.passage}
              </p>
              <button
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                className="text-xs font-medium text-muted-foreground underline-offset-2 hover:text-primary hover:underline"
              >
                {showTranslation ? t.lessons.listening.hideText : t.lessons.reading.showTranslation}
              </button>
              {showTranslation && (
                <p className="rounded-md bg-muted/40 p-3 text-xs italic text-muted-foreground">
                  {exercise.content.translation}
                </p>
              )}
            </CardContent>
          </Card>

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
                      aria-label={`${t.a11y.yourAnswerField} ${i + 1}`}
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
                {t.lessons.reading.tryAnother}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
