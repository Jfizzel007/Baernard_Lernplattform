"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles, MessageSquare, BookOpen, GraduationCap, Check, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { CEFR_LEVELS, CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { THEMES, type Theme } from "@/lib/store";
import { cn } from "@/lib/utils";

const STEPS = ["welcome", "level", "language-and-theme", "vocab-set", "next-up"] as const;
type Step = (typeof STEPS)[number];

/** Starter word list offered in the onboarding for each chosen level. */
const STARTER_SET_BY_LEVEL: Record<CefrLevel, string> = {
  A1: "a1-starter",
  A2: "a2-starter",
  B1: "b1-starter",
  B2: "b2-starter",
  C1: "c1-starter",
  C2: "c2-mastery",
};

export function Onboarding() {
  const t = useT();
  const onboardingDone = useUserStore((s) => s.onboardingDone);
  const setOnboardingDone = useUserStore((s) => s.setOnboardingDone);
  const hydrated = useUserStore((s) => s.hydrated);

  const cefrLevel = useUserStore((s) => s.cefrLevel);
  const dailyLimit = useUserStore((s) => s.dailyNewLimit);
  const setCefrLevel = useUserStore((s) => s.setCefrLevel);
  const theme = useUserStore((s) => s.theme);
  const setTheme = useUserStore((s) => s.setTheme);
  const language = useUserStore((s) => s.language);

  const [step, setStep] = useState<Step>("welcome");
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState<{ added: number; skipped: number } | null>(null);

  // Sub-state for the level step. "choose" → user picks quiz vs. manual,
  // "quiz" → 5-question test in progress, "result" → show suggested level,
  // "manual" → original CEFR grid.
  const [levelMode, setLevelMode] = useState<"choose" | "quiz" | "result" | "manual">("choose");
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);

  // Don't render anything until hydrated, and only if onboarding hasn't been done.
  const visible = hydrated && !onboardingDone;
  // The modal stays mounted (AppChrome), so "Onboarding erneut abspielen"
  // in Settings would otherwise resume at the last step with the old quiz
  // result. Start fresh every time it opens.
  useEffect(() => {
    if (!visible) return;
    setStep("welcome");
    setLevelMode("choose");
    setQuizIndex(0);
    setQuizAnswers([]);
    setImported(null);
  }, [visible]);

  // Lock body scroll while modal open.
  useEffect(() => {
    if (!visible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [visible]);

  if (!visible) return null;

  const stepIdx = STEPS.indexOf(step);
  const next = () => {
    if (stepIdx < STEPS.length - 1) setStep(STEPS[stepIdx + 1]);
  };
  const finish = () => setOnboardingDone(true);

  const importStarter = async () => {
    setImporting(true);
    try {
      // The list matching the level picked in the previous step — a B1
      // learner used to get the A1 list here.
      const setId = STARTER_SET_BY_LEVEL[cefrLevel] ?? "a1-starter";
      const res = await fetch("/api/vocab/import-set", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ setId, dailyLimit }),
      });
      const data = await res.json();
      if (res.ok) setImported({ added: data.added, skipped: data.skipped });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <Card className="neon-card relative w-full max-w-lg">
        <button
          onClick={finish}
          className="absolute right-3 top-3 rounded-full p-1 text-muted-foreground hover:bg-secondary"
          aria-label={t.common.cancel}
        >
          <X className="h-4 w-4" />
        </button>
        <CardHeader>
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            Bärnard · {stepIdx + 1}/{STEPS.length}
          </div>

          {step === "welcome" && (
            <>
              <CardTitle className="mt-2 text-2xl">{t.onboarding.welcomeTitle}</CardTitle>
              <CardDescription>{t.onboarding.welcomeDesc}</CardDescription>
            </>
          )}
          {step === "level" && (
            <>
              <CardTitle className="mt-2 text-2xl">{t.onboarding.levelTitle}</CardTitle>
              <CardDescription>{t.onboarding.levelDesc}</CardDescription>
            </>
          )}
          {step === "language-and-theme" && (
            <>
              <CardTitle className="mt-2 text-2xl">{t.onboarding.themeTitle}</CardTitle>
              <CardDescription>{t.onboarding.themeDesc}</CardDescription>
            </>
          )}
          {step === "vocab-set" && (
            <>
              <CardTitle className="mt-2 text-2xl">{t.onboarding.vocabTitle}</CardTitle>
              <CardDescription>
                {t.onboarding.vocabDesc(cefrLevel === "A2" ? "A2" : "A1")}
              </CardDescription>
            </>
          )}
          {step === "next-up" && (
            <>
              <CardTitle className="mt-2 text-2xl">{t.onboarding.doneTitle}</CardTitle>
              <CardDescription>{t.onboarding.doneDesc}</CardDescription>
            </>
          )}
        </CardHeader>

        <CardContent className="space-y-4">
          {step === "welcome" && (
            <div className="space-y-3">
              {/* Cool bear introducing himself — only shows in the welcome
                  step, so it's a single "Hi, I'm your coach" moment. */}
              <div className="flex justify-center">
                <div className="relative h-32 w-32">
                  <Image
                    src="/mascot/bear-cool.png"
                    alt=""
                    fill
                    sizes="128px"
                    className="object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
                    priority
                  />
                </div>
              </div>
              <ul className="space-y-2 text-sm">
                {[
                  { icon: MessageSquare, text: t.onboarding.featureChat },
                  { icon: BookOpen, text: t.onboarding.featureVocab },
                  { icon: GraduationCap, text: t.onboarding.featureTest },
                ].map((f, i) => (
                  <li key={i} className="flex items-center gap-2 rounded-md border bg-card/40 p-2">
                    <f.icon className="h-4 w-4 text-primary" />
                    <span>{f.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {step === "level" && levelMode === "choose" && (
            <div className="space-y-2">
              <Button
                onClick={() => {
                  setLevelMode("quiz");
                  setQuizIndex(0);
                  setQuizAnswers([]);
                }}
                className="w-full"
                size="lg"
              >
                <GraduationCap className="h-4 w-4" />
                {t.onboarding.takeQuizBtn}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                {t.onboarding.takeQuizHint}
              </p>
              <button
                onClick={() => setLevelMode("manual")}
                className="block w-full pt-1 text-center text-xs text-muted-foreground underline-offset-2 hover:underline"
              >
                {t.onboarding.iKnowMyLevel}
              </button>
            </div>
          )}

          {step === "level" && levelMode === "quiz" && (
            <LevelQuiz
              index={quizIndex}
              total={LEVEL_QUIZ.length}
              question={LEVEL_QUIZ[quizIndex]}
              onAnswer={(optIndex) => {
                const nextAnswers = [...quizAnswers, optIndex];
                setQuizAnswers(nextAnswers);
                if (quizIndex + 1 < LEVEL_QUIZ.length) {
                  setQuizIndex(quizIndex + 1);
                } else {
                  // Calculate score → level, set it, show result.
                  const correct = nextAnswers.reduce(
                    (sum, ans, i) => (ans === LEVEL_QUIZ[i].correctIndex ? sum + 1 : sum),
                    0
                  );
                  const suggested = quizScoreToLevel(correct);
                  setCefrLevel(suggested);
                  setLevelMode("result");
                }
              }}
            />
          )}

          {step === "level" && levelMode === "result" && (
            <QuizResult
              answers={quizAnswers}
              suggested={cefrLevel}
              onAccept={next}
              onChangeLevel={() => setLevelMode("manual")}
            />
          )}

          {step === "level" && levelMode === "manual" && (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2">
                {CEFR_LEVELS.map((lvl) => {
                  const active = lvl === cefrLevel;
                  return (
                    <button
                      key={lvl}
                      onClick={() => setCefrLevel(lvl)}
                      className={cn(
                        "rounded-lg border p-3 text-center transition-all",
                        active
                          ? "border-primary bg-primary/10"
                          : "border-border hover:border-primary/40"
                      )}
                    >
                      <div className="text-lg font-semibold">{lvl}</div>
                      <div
                        className={cn(
                          "mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold",
                          CEFR_LEVEL_COLORS[lvl]
                        )}
                      >
                        {t.level.labels[lvl].split(" — ")[1] ?? lvl}
                      </div>
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => {
                  setLevelMode("choose");
                  setQuizIndex(0);
                  setQuizAnswers([]);
                }}
                className="block w-full pt-1 text-center text-xs text-muted-foreground underline-offset-2 hover:underline"
              >
                {t.onboarding.backToQuiz}
              </button>
            </div>
          )}

          {step === "language-and-theme" && (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                {t.onboarding.currentLang}: <span className="font-medium">{language === "de" ? "Deutsch" : "English"}</span>
              </p>
              <div className="grid grid-cols-3 gap-2">
                {THEMES.map((th) => (
                  <button
                    key={th}
                    onClick={() => setTheme(th)}
                    className={cn(
                      "rounded-lg border p-3 text-center text-sm transition-all",
                      theme === th
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/40"
                    )}
                  >
                    {t.theme[themeLabelKey(th)]}
                    <div className="text-[10px] text-muted-foreground">
                      {t.theme[themeTaglineKey(th)]}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === "vocab-set" && (
            <div className="space-y-3">
              {!imported ? (
                <Button onClick={importStarter} disabled={importing} className="w-full">
                  {importing
                    ? "…"
                    : t.onboarding.importBtn(cefrLevel)}
                </Button>
              ) : (
                <div className="rounded-md border border-emerald-500/40 bg-emerald-500/5 p-3 text-sm">
                  <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
                    <Check className="h-4 w-4" />
                    {t.onboarding.importDone(imported.added)}
                  </div>
                </div>
              )}
              <p className="text-xs text-muted-foreground">{t.onboarding.importHint}</p>
            </div>
          )}

          {step === "next-up" && (
            <div className="space-y-3 text-sm">
              <p>{t.onboarding.nextUpHint}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <Button asChild onClick={finish}>
                  <Link href="/conversation">
                    <MessageSquare className="h-4 w-4" />
                    {t.home.ctaPrimary}
                  </Link>
                </Button>
                <Button asChild variant="outline" onClick={finish}>
                  <Link href="/vocabulary/review">
                    <BookOpen className="h-4 w-4" />
                    {t.home.ctaSecondary}
                  </Link>
                </Button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <Button variant="ghost" size="sm" onClick={finish}>
              {t.onboarding.skipAll}
            </Button>
            {step !== "next-up" && (
              <Button onClick={next} size="sm">
                {t.onboarding.next}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// CEFR self-assessment quiz
// ─────────────────────────────────────────────────────────────────────────

interface QuizQuestion {
  /** Targeted CEFR level — informational only. */
  level: CefrLevel;
  /** Sentence with one ___ blank, or an English question prompt. */
  prompt: string;
  /** 4 options. */
  options: string[];
  /** 0-based index of the correct option. */
  correctIndex: number;
}

const LEVEL_QUIZ: QuizQuestion[] = [
  {
    level: "A1",
    prompt: "I ___ a teacher.",
    options: ["am", "is", "are", "be"],
    correctIndex: 0,
  },
  {
    level: "A2",
    prompt: "She ___ to Paris last summer.",
    options: ["goes", "went", "gone", "was going"],
    correctIndex: 1,
  },
  {
    level: "B1",
    prompt: "If I ___ rich, I would travel the world.",
    options: ["am", "was", "were", "be"],
    correctIndex: 2,
  },
  {
    level: "B2",
    prompt: "By the time we arrived, the film ___ .",
    options: ["started", "was started", "had already started", "has started"],
    correctIndex: 2,
  },
  {
    level: "C1",
    prompt: "Hardly ___ down when the phone rang again.",
    options: ["had I sat", "I had sat", "did I sat", "I sat"],
    correctIndex: 0,
  },
];

/** Score (0–5) → suggested CEFR level. Slightly conservative — better
 *  to start a notch lower than to drown in too-hard material. */
function quizScoreToLevel(correct: number): CefrLevel {
  if (correct <= 0) return "A1";
  if (correct === 1) return "A2";
  if (correct === 2) return "A2";
  if (correct === 3) return "B1";
  if (correct === 4) return "B2";
  return "C1"; // 5/5
}

function LevelQuiz({
  index,
  total,
  question,
  onAnswer,
}: {
  index: number;
  total: number;
  question: QuizQuestion;
  onAnswer: (optionIndex: number) => void;
}) {
  const t = useT();
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="font-semibold uppercase tracking-wider">
          {t.onboarding.quizPosition(index + 1, total)}
        </span>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 font-semibold",
            CEFR_LEVEL_COLORS[question.level]
          )}
        >
          {question.level}
        </span>
      </div>
      <div className="rounded-lg border bg-card/40 p-4 text-base">{question.prompt}</div>
      <div className="grid gap-2">
        {question.options.map((opt, i) => (
          <button
            key={i}
            onClick={() => onAnswer(i)}
            className="rounded-lg border border-input bg-background px-3 py-2 text-left text-sm transition-colors hover:border-primary/40 hover:bg-accent/30"
          >
            <span className="mr-2 font-mono text-xs text-muted-foreground">
              {String.fromCharCode(65 + i)}
            </span>
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function QuizResult({
  answers,
  suggested,
  onAccept,
  onChangeLevel,
}: {
  answers: number[];
  suggested: CefrLevel;
  onAccept: () => void;
  onChangeLevel: () => void;
}) {
  const t = useT();
  const correct = answers.reduce(
    (sum, ans, i) => (ans === LEVEL_QUIZ[i].correctIndex ? sum + 1 : sum),
    0
  );
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-center">
        <p className="text-xs uppercase tracking-wider text-primary">
          {t.onboarding.quizResult}
        </p>
        <div className="mt-2 text-4xl font-semibold">
          <span
            className={cn(
              "inline-block rounded-lg px-3 py-1",
              CEFR_LEVEL_COLORS[suggested]
            )}
          >
            {suggested}
          </span>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {t.onboarding.quizResultHint(correct, LEVEL_QUIZ.length)}
        </p>
      </div>
      <div className="grid gap-1">
        {LEVEL_QUIZ.map((q, i) => {
          const ok = answers[i] === q.correctIndex;
          return (
            <div
              key={i}
              className="flex items-start gap-2 rounded-md border bg-card/40 p-2 text-xs"
            >
              {ok ? (
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
              ) : (
                <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
              )}
              <div className="min-w-0 flex-1">
                <div className="text-foreground">
                  {q.prompt.replace("___", `[${q.options[answers[i]] ?? "?"}]`)}
                </div>
                {!ok && (
                  <div className="text-muted-foreground">
                    → {q.options[q.correctIndex]}
                  </div>
                )}
              </div>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                  CEFR_LEVEL_COLORS[q.level]
                )}
              >
                {q.level}
              </span>
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={onAccept}>
          <Check className="h-3.5 w-3.5" />
          {t.onboarding.quizAccept(suggested)}
        </Button>
        <Button variant="outline" onClick={onChangeLevel}>
          {t.onboarding.quizOverride}
        </Button>
      </div>
    </div>
  );
}

function themeLabelKey(th: Theme): Theme {
  return th;
}

type ThemeTaglineKey =
  | "vibrantTagline"
  | "paperTagline"
  | "sunsetTagline"
  | "forestTagline"
  | "galaxyTagline"
  | "cyberpunkTagline";

function themeTaglineKey(th: Theme): ThemeTaglineKey {
  switch (th) {
    case "vibrant": return "vibrantTagline";
    case "paper": return "paperTagline";
    case "sunset": return "sunsetTagline";
    case "forest": return "forestTagline";
    case "galaxy": return "galaxyTagline";
    case "cyberpunk": return "cyberpunkTagline";
  }
}
