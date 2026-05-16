"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ClipboardList,
  BookOpen,
  GraduationCap,
  Trophy,
  Headphones,
  Mic,
  PenLine,
  Glasses,
  Ear,
  Library,
  ListChecks,
  Link2,
  Languages,
  Shuffle,
  ListOrdered,
} from "lucide-react";
import { useT } from "@/lib/i18n";
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";

interface Achievement {
  cefrLevel: string;
  score: number;
  passedAt: string;
}

interface Props {
  level: CefrLevel;
  onSelect: (
    view:
      | "cloze"
      | "test"
      | "listening"
      | "pronunciation"
      | "writing"
      | "reading"
      | "audioDrill"
      | "grammar"
      | "verbs"
      | "collocations"
      | "translation"
      | "mixed"
      | "voiceJournal"
      | "wordOrder"
  ) => void;
}

export function LessonsOverview({ level, onSelect }: Props) {
  const t = useT();
  const [achievements, setAchievements] = useState<Achievement[] | null>(null);

  useEffect(() => {
    fetch("/api/achievements")
      .then((r) => r.json())
      .then((d) => setAchievements(d.achievements ?? []))
      .catch(() => setAchievements([]));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
          {t.lessons.chooseSection}
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-semibold",
              CEFR_LEVEL_COLORS[level]
            )}
          >
            {level}
          </span>
        </div>
        {achievements && achievements.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Trophy className="h-3.5 w-3.5 text-amber-500" />
            {achievements.map((a) => (
              <Badge
                key={a.cefrLevel}
                variant="outline"
                className={cn(
                  "h-5 px-2 text-[10px] font-medium",
                  CEFR_LEVEL_COLORS[a.cefrLevel as CefrLevel]
                )}
              >
                {a.cefrLevel}
              </Badge>
            ))}
          </div>
        )}
      </div>

      <Section
        emoji="📝"
        title={t.lessons.sectionPracticeTitle}
        desc={t.lessons.sectionPracticeDesc}
      >
        <LessonCard
          icon={Shuffle}
          title={t.lessons.mixed.cardTitle}
          desc={t.lessons.mixed.cardDesc}
          cta={t.lessons.mixed.startBtn}
          highlight
          onClick={() => onSelect("mixed")}
        />
        <LessonCard
          icon={ClipboardList}
          title={t.lessons.cloze.cardTitle}
          desc={t.lessons.cloze.cardDesc}
          cta={t.lessons.cloze.startBtn}
          onClick={() => onSelect("cloze")}
        />
        <LessonCard
          icon={Glasses}
          title={t.lessons.reading.cardTitle}
          desc={t.lessons.reading.cardDesc}
          cta={t.lessons.reading.startBtn}
          onClick={() => onSelect("reading")}
        />
        <LessonCard
          icon={Headphones}
          title={t.lessons.listening.cardTitle}
          desc={t.lessons.listening.cardDesc}
          cta={t.lessons.listening.startBtn}
          onClick={() => onSelect("listening")}
        />
        <LessonCard
          icon={Ear}
          title={t.lessons.audioDrill.cardTitle}
          desc={t.lessons.audioDrill.cardDesc}
          cta={t.lessons.audioDrill.startBtn}
          onClick={() => onSelect("audioDrill")}
        />
        <LessonCard
          icon={Mic}
          title={t.lessons.pronunciation.cardTitle}
          desc={t.lessons.pronunciation.cardDesc}
          cta={t.lessons.pronunciation.startBtn}
          onClick={() => onSelect("pronunciation")}
        />
        <LessonCard
          icon={PenLine}
          title={t.lessons.writing.cardTitle}
          desc={t.lessons.writing.cardDesc}
          cta={t.lessons.writing.startBtn}
          onClick={() => onSelect("writing")}
        />
        <LessonCard
          icon={Languages}
          title={t.lessons.translation.cardTitle}
          desc={t.lessons.translation.cardDesc}
          cta={t.lessons.translation.startBtn}
          onClick={() => onSelect("translation")}
        />
        <LessonCard
          icon={Mic}
          title={t.lessons.voiceJournal.cardTitle}
          desc={t.lessons.voiceJournal.cardDesc}
          cta={t.lessons.voiceJournal.startBtn}
          onClick={() => onSelect("voiceJournal")}
        />
      </Section>

      <Section
        emoji="📚"
        title={t.lessons.sectionStudyTitle}
        desc={t.lessons.sectionStudyDesc}
      >
        <LessonCard
          icon={Library}
          title={t.lessons.grammar.cardTitle}
          desc={t.lessons.grammar.cardDesc}
          cta={t.lessons.grammar.startBtn}
          onClick={() => onSelect("grammar")}
        />
        <LessonCard
          icon={ListChecks}
          title={t.lessons.irregularVerbs.cardTitle}
          desc={t.lessons.irregularVerbs.cardDesc}
          cta={t.lessons.irregularVerbs.startBtn}
          onClick={() => onSelect("verbs")}
        />
        <LessonCard
          icon={Link2}
          title={t.lessons.collocations.cardTitle}
          desc={t.lessons.collocations.cardDesc}
          cta={t.lessons.collocations.startBtn}
          onClick={() => onSelect("collocations")}
        />
        <LessonCard
          icon={ListOrdered}
          title={t.lessons.wordOrder.cardTitle}
          desc={t.lessons.wordOrder.cardDesc}
          cta={t.lessons.wordOrder.startBtn}
          onClick={() => onSelect("wordOrder")}
        />
      </Section>

      <Section
        emoji="🎯"
        title={t.lessons.sectionTestTitle}
        desc={t.lessons.sectionTestDesc}
      >
        <LessonCard
          icon={GraduationCap}
          title={t.levelTest.cardTitle}
          desc={t.levelTest.cardDesc}
          cta={t.levelTest.startBtn}
          highlight
          onClick={() => onSelect("test")}
        />
      </Section>
    </div>
  );
}

function Section({
  emoji,
  title,
  desc,
  children,
}: {
  emoji: string;
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-baseline gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-foreground">
          <span className="mr-1.5">{emoji}</span>
          {title}
        </h2>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  );
}

function LessonCard({
  icon: Icon,
  title,
  desc,
  cta,
  onClick,
  variant,
  highlight,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  cta: string;
  onClick: () => void;
  variant?: "default" | "outline";
  highlight?: boolean;
}) {
  return (
    <Card className={cn("neon-card flex h-full flex-col", highlight && "border-amber-400/30")}>
      <CardHeader className="flex-1">
        <div
          className={cn(
            "inline-flex h-9 w-9 items-center justify-center rounded-lg text-white",
            highlight
              ? "bg-gradient-to-br from-amber-400 to-orange-500"
              : "brand-gradient-bg"
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
        <CardTitle className="mt-3">{title}</CardTitle>
        <CardDescription>{desc}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={onClick} variant={variant === "outline" ? "outline" : "default"}>
          {cta}
        </Button>
      </CardContent>
    </Card>
  );
}
