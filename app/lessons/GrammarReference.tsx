"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  X as XIcon,
  Lightbulb,
  Sparkles,
  List,
  Network,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n";
import { useUserStore } from "@/lib/store";
import { GRAMMAR_TOPICS, type GrammarTopic } from "@/lib/grammar/topics";
import { CEFR_LEVELS, CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn } from "@/lib/utils";

interface Props {
  onBack: () => void;
  /** Open with a drill for this topic instead of just reading. */
  onDrill?: (topicId: string) => void;
}

const CATEGORY_LABELS_DE: Record<GrammarTopic["category"], string> = {
  articles: "Artikel",
  pronouns: "Pronomen",
  verbs: "Verben",
  tenses: "Zeiten",
  questions: "Fragen",
  prepositions: "Präpositionen",
  modals: "Modalverben",
  conditionals: "Konditionalsätze",
  passive: "Passiv",
  discourse: "Diskurs",
};

const CATEGORY_LABELS_EN: Record<GrammarTopic["category"], string> = {
  articles: "Articles",
  pronouns: "Pronouns",
  verbs: "Verbs",
  tenses: "Tenses",
  questions: "Questions",
  prepositions: "Prepositions",
  modals: "Modals",
  conditionals: "Conditionals",
  passive: "Passive",
  discourse: "Discourse",
};

export function GrammarReference({ onBack, onDrill }: Props) {
  const t = useT();
  const language = useUserStore((s) => s.language);
  const userLevel = useUserStore((s) => s.cefrLevel);
  const topicDrills = useUserStore((s) => s.topicDrills);
  const bumpTopicDrill = useUserStore((s) => s.bumpTopicDrill);
  const [levelFilter, setLevelFilter] = useState<"all" | CefrLevel>(userLevel);
  const [query, setQuery] = useState("");
  const [openTopic, setOpenTopic] = useState<GrammarTopic | null>(null);
  const [view, setView] = useState<"list" | "tree">("list");

  const labels = language === "de" ? CATEGORY_LABELS_DE : CATEGORY_LABELS_EN;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GRAMMAR_TOPICS.filter((topic) => {
      if (levelFilter !== "all" && topic.cefrLevel !== levelFilter) return false;
      if (!q) return true;
      const blob = (
        topic.title.de +
        " " +
        topic.title.en +
        " " +
        topic.explanation.de +
        " " +
        topic.explanation.en +
        " " +
        labels[topic.category]
      ).toLowerCase();
      return blob.includes(q);
    });
  }, [levelFilter, query, labels]);

  // Every drill entry point bumps the counter so the skill-tree mastery
  // tint reflects drills started from the topic detail page too.
  const startDrill = (topicId: string) => {
    bumpTopicDrill(topicId);
    onDrill?.(topicId);
  };

  if (openTopic) {
    return (
      <GrammarTopicDetail
        topic={openTopic}
        onBack={() => setOpenTopic(null)}
        onDrill={onDrill ? startDrill : undefined}
        labels={labels}
      />
    );
  }

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="h-4 w-4" />
        {t.lessons.sets.back}
      </Button>

      <header>
        <h2 className="text-xl font-semibold">{t.lessons.grammar.cardTitle}</h2>
        <p className="text-sm text-muted-foreground">{t.lessons.grammar.intro}</p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.lessons.grammar.searchPlaceholder}
          aria-label={t.a11y.searchTopics}
          className="flex-1 min-w-[200px]"
        />
        <div className="inline-flex items-center rounded-md border border-input bg-background p-0.5 text-xs font-semibold">
          <button
            onClick={() => setView("list")}
            className={cn(
              "inline-flex items-center gap-1 rounded px-2 py-1 transition-colors",
              view === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            )}
            title={t.lessons.grammar.viewList}
          >
            <List className="h-3 w-3" />
            {t.lessons.grammar.viewList}
          </button>
          <button
            onClick={() => setView("tree")}
            className={cn(
              "inline-flex items-center gap-1 rounded px-2 py-1 transition-colors",
              view === "tree" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            )}
            title={t.lessons.grammar.viewTree}
          >
            <Network className="h-3 w-3" />
            {t.lessons.grammar.viewTree}
          </button>
        </div>
        {view === "list" && (
          <div className="flex flex-wrap gap-1">
            <FilterChip
              active={levelFilter === "all"}
              onClick={() => setLevelFilter("all")}
            >
              {t.vocabulary.allLevels}
            </FilterChip>
            {CEFR_LEVELS.map((lvl) => (
              <FilterChip
                key={lvl}
                active={levelFilter === lvl}
                onClick={() => setLevelFilter(lvl)}
              >
                {lvl}
              </FilterChip>
            ))}
          </div>
        )}
      </div>

      {view === "tree" ? (
        <SkillTreeView
          topics={GRAMMAR_TOPICS}
          drills={topicDrills}
          query={query}
          language={language}
          labels={labels}
          onOpen={(topic) => setOpenTopic(topic)}
          onDrill={startDrill}
        />
      ) : filtered.length === 0 ? (
        <p className="rounded-md border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
          {t.lessons.grammar.noMatch}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((topic) => (
            <Card
              key={topic.id}
              className="neon-card cursor-pointer transition-transform hover:-translate-y-0.5"
              onClick={() => setOpenTopic(topic)}
              role="button"
              tabIndex={0}
              aria-label={topic.title[language]}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setOpenTopic(topic);
                }
              }}
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">
                    {topic.title[language]}
                  </CardTitle>
                  <Badge
                    variant="outline"
                    className={cn(
                      "h-5 text-[10px]",
                      CEFR_LEVEL_COLORS[topic.cefrLevel]
                    )}
                  >
                    {topic.cefrLevel}
                  </Badge>
                </div>
                <CardDescription className="text-xs">
                  {labels[topic.category]}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="line-clamp-3 text-xs text-muted-foreground">
                  {topic.explanation[language]}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Skill tree view: CEFR-laddered grid of grammar topics, mastery-tinted by
// how many times the user has drilled each topic.
// ─────────────────────────────────────────────────────────────────────────

function SkillTreeView({
  topics,
  drills,
  query,
  language,
  labels,
  onOpen,
  onDrill,
}: {
  topics: readonly GrammarTopic[];
  drills: Record<string, number>;
  query: string;
  language: "de" | "en";
  labels: Record<GrammarTopic["category"], string>;
  onOpen: (topic: GrammarTopic) => void;
  onDrill: (topicId: string) => void;
}) {
  const t = useT();

  // Group topics by CEFR level. Each row = one level.
  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<CefrLevel, GrammarTopic[]>();
    for (const lvl of CEFR_LEVELS) map.set(lvl, []);
    for (const topic of topics) {
      if (q) {
        const blob = (topic.title.de + " " + topic.title.en + " " + labels[topic.category]).toLowerCase();
        if (!blob.includes(q)) continue;
      }
      map.get(topic.cefrLevel as CefrLevel)?.push(topic);
    }
    return map;
  }, [topics, query, labels]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 rounded-md border bg-card/30 p-3 text-[11px] text-muted-foreground">
        <span className="font-semibold uppercase tracking-wider">
          {t.lessons.grammar.masteryLegend}:
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
          {t.lessons.grammar.masteryUntried}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          {t.lessons.grammar.masteryStarted}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
          {t.lessons.grammar.masteryFamiliar}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          {t.lessons.grammar.masteryMastered}
        </span>
      </div>

      {CEFR_LEVELS.map((lvl) => {
        const row = grouped.get(lvl) ?? [];
        if (row.length === 0) return null;
        return (
          <div key={lvl} className="space-y-2">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "rounded-md px-2 py-0.5 text-xs font-semibold",
                  CEFR_LEVEL_COLORS[lvl]
                )}
              >
                {lvl}
              </span>
              <div className="h-px flex-1 bg-border" />
              <span className="text-[10px] text-muted-foreground tabular-nums">
                {row.length} {row.length === 1 ? t.lessons.grammar.topicOne : t.lessons.grammar.topicMany}
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {row.map((topic) => (
                <SkillNode
                  key={topic.id}
                  topic={topic}
                  drills={drills[topic.id] ?? 0}
                  language={language}
                  onOpen={() => onOpen(topic)}
                  onDrill={() => onDrill(topic.id)}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SkillNode({
  topic,
  drills,
  language,
  onOpen,
  onDrill,
}: {
  topic: GrammarTopic;
  drills: number;
  language: "de" | "en";
  onOpen: () => void;
  onDrill: () => void;
}) {
  const t = useT();
  // Mastery tiers are tuned for sensible visual progression with the local
  // drill counter — nothing scientific, but a clear "more = greener" signal.
  const tierColor =
    drills === 0
      ? "bg-slate-400"
      : drills < 3
        ? "bg-amber-400"
        : drills < 8
          ? "bg-cyan-400"
          : "bg-emerald-500";

  return (
    <div className="relative rounded-lg border bg-card/40 p-2.5 transition-colors hover:border-primary/40">
      <button
        type="button"
        onClick={onOpen}
        className="block w-full text-left"
      >
        <div className="flex items-center gap-2">
          <span className={cn("h-2 w-2 shrink-0 rounded-full", tierColor)} />
          <span className="truncate text-sm font-medium">{topic.title[language]}</span>
        </div>
        <p className="mt-1 line-clamp-2 text-[10px] text-muted-foreground">
          {topic.explanation[language]}
        </p>
      </button>
      <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
        <span>
          {drills === 0 ? t.lessons.grammar.notDrilled : t.lessons.grammar.drilled(drills)}
        </span>
        <button
          type="button"
          onClick={onDrill}
          className="inline-flex items-center gap-1 rounded bg-primary/10 px-1.5 py-0.5 font-semibold text-primary hover:bg-primary/20"
        >
          <Sparkles className="h-2.5 w-2.5" />
          {t.lessons.grammar.drillBtn}
        </button>
      </div>
    </div>
  );
}

function GrammarTopicDetail({
  topic,
  onBack,
  onDrill,
  labels,
}: {
  topic: GrammarTopic;
  onBack: () => void;
  onDrill?: (topicId: string) => void;
  labels: Record<GrammarTopic["category"], string>;
}) {
  const t = useT();
  const language = useUserStore((s) => s.language);

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="h-4 w-4" />
        {t.lessons.grammar.backToList}
      </Button>

      <Card className="neon-card">
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1.5">
              <CardTitle className="text-2xl">{topic.title[language]}</CardTitle>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                {labels[topic.category]}
              </p>
            </div>
            <Badge
              variant="outline"
              className={cn("h-5 text-[10px]", CEFR_LEVEL_COLORS[topic.cefrLevel])}
            >
              {topic.cefrLevel}
            </Badge>
          </div>
          <CardDescription className="pt-2 text-base">
            {topic.explanation[language]}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <BookOpen className="h-3.5 w-3.5" />
              {t.lessons.grammar.rules}
            </div>
            <ul className="space-y-1.5 text-sm">
              {topic.rules[language].map((r, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-primary" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t.lessons.grammar.examples}
            </div>
            <div className="space-y-2">
              {topic.examples.map((ex, i) => (
                <div key={i} className="rounded-md border bg-card/40 p-3 text-sm">
                  <div className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span>{ex.ok}</span>
                  </div>
                  {ex.notOk && (
                    <div className="mt-1 flex items-start gap-2">
                      <XIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                      <span className="text-rose-700 line-through decoration-rose-700/40 dark:text-rose-300">
                        {ex.notOk}
                      </span>
                    </div>
                  )}
                  {ex.note && (
                    <p className="mt-1 pl-5 text-xs italic text-muted-foreground">
                      {ex.note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {topic.mnemonic && (
            <div className="rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 text-sm">
              <div className="flex items-start gap-2">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                    {t.lessons.grammar.mnemonic}
                  </div>
                  <p className="mt-0.5">{topic.mnemonic[language]}</p>
                </div>
              </div>
            </div>
          )}

          {onDrill && (
            <Button onClick={() => onDrill(topic.id)} className="w-full">
              <Sparkles className="h-4 w-4" />
              {t.lessons.grammar.startDrill}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-background text-muted-foreground hover:border-primary/40"
      )}
    >
      {children}
    </button>
  );
}
