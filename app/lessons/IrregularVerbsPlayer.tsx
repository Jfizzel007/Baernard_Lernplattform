"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, X as XIcon, Sparkles, Eye, EyeOff } from "lucide-react";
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
import { CEFR_LEVEL_COLORS, type CefrLevel } from "@/lib/cefr";
import { cn, shuffle } from "@/lib/utils";

interface Props {
  level: CefrLevel;
  onBack: () => void;
}

type Mode = "study" | "drill";

const BATCH_SIZE = 8;

function normalize(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\s/]/gu, "")
    .replace(/\s+/g, " ");
}

function answerMatches(user: string, expected: string): boolean {
  // expected may contain "/" for multiple acceptable forms ("was/were", "got/gotten").
  const userN = normalize(user);
  const accepted = expected.split("/").map((s) => normalize(s));
  return accepted.includes(userN);
}

export function IrregularVerbsPlayer({ level, onBack }: Props) {
  const t = useT();
  const language = useUserStore((s) => s.language);
  const [mode, setMode] = useState<Mode>("study");
  const all = useMemo(() => irregularVerbsForLevel(level), [level]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
          {t.lessons.sets.back}
        </Button>
        <div className="inline-flex items-center rounded-md border border-input bg-background p-0.5 text-xs font-semibold">
          <button
            onClick={() => setMode("study")}
            className={cn(
              "rounded px-3 py-1 transition-colors",
              mode === "study"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            )}
          >
            {t.lessons.irregularVerbs.modeStudy}
          </button>
          <button
            onClick={() => setMode("drill")}
            className={cn(
              "rounded px-3 py-1 transition-colors",
              mode === "drill"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            )}
          >
            {t.lessons.irregularVerbs.modeDrill}
          </button>
        </div>
      </div>

      {mode === "study" ? (
        <StudyTable verbs={all} language={language} />
      ) : (
        <DrillSession verbs={all} />
      )}
    </div>
  );
}

function StudyTable({
  verbs,
  language,
}: {
  verbs: IrregularVerb[];
  language: "de" | "en";
}) {
  const t = useT();
  const [filter, setFilter] = useState("");
  const [showTranslation, setShowTranslation] = useState(true);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return verbs;
    return verbs.filter((v) =>
      [v.infinitive, v.pastSimple, v.pastParticiple, v.germanTranslation]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [filter, verbs]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={t.lessons.irregularVerbs.searchPlaceholder}
          aria-label={t.a11y.searchVerbs}
          className="flex-1 min-w-[200px]"
        />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowTranslation((v) => !v)}
        >
          {showTranslation ? (
            <EyeOff className="h-3.5 w-3.5" />
          ) : (
            <Eye className="h-3.5 w-3.5" />
          )}
          {showTranslation
            ? t.lessons.irregularVerbs.hideTranslation
            : t.lessons.irregularVerbs.showTranslation}
        </Button>
      </div>
      <Card className="neon-card">
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left">
                  {t.lessons.irregularVerbs.colInfinitive}
                </th>
                <th className="px-3 py-2 text-left">
                  {t.lessons.irregularVerbs.colPastSimple}
                </th>
                <th className="px-3 py-2 text-left">
                  {t.lessons.irregularVerbs.colPastParticiple}
                </th>
                <th className="px-3 py-2 text-left">
                  {t.lessons.irregularVerbs.colPresentParticiple}
                </th>
                {showTranslation && (
                  <th className="px-3 py-2 text-left">
                    {language === "de" ? "Deutsch" : "German"}
                  </th>
                )}
                <th className="px-3 py-2 text-left">
                  {t.lessons.irregularVerbs.colLevel}
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((v) => (
                <tr key={v.infinitive} className="border-b last:border-0 hover:bg-accent/30">
                  <td className="px-3 py-2 font-semibold">{v.infinitive}</td>
                  <td className="px-3 py-2">{v.pastSimple}</td>
                  <td className="px-3 py-2">{v.pastParticiple}</td>
                  <td className="px-3 py-2 text-muted-foreground italic">
                    {presentParticiple(v.infinitive.split("/")[0])}
                  </td>
                  {showTranslation && (
                    <td className="px-3 py-2 text-muted-foreground">
                      {v.germanTranslation}
                    </td>
                  )}
                  <td className="px-3 py-2">
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-5 text-[10px]",
                        CEFR_LEVEL_COLORS[v.cefrLevel]
                      )}
                    >
                      {v.cefrLevel}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="p-6 text-center text-sm text-muted-foreground">
              {t.lessons.irregularVerbs.noMatch}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function DrillSession({ verbs }: { verbs: IrregularVerb[] }) {
  const t = useT();
  const [batch, setBatch] = useState<IrregularVerb[]>([]);
  const [index, setIndex] = useState(0);
  const [v2, setV2] = useState("");
  const [v3, setV3] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);

  // Initial batch.
  useEffect(() => {
    if (batch.length === 0 && verbs.length > 0) {
      setBatch(shuffle(verbs).slice(0, BATCH_SIZE));
    }
  }, [verbs, batch.length]);

  if (batch.length === 0) {
    return (
      <Card className="neon-card">
        <CardContent className="pt-6 text-sm text-muted-foreground">
          {t.lessons.irregularVerbs.empty}
        </CardContent>
      </Card>
    );
  }

  if (index >= batch.length) {
    const correct = results.filter(Boolean).length;
    return (
      <Card className="neon-card">
        <CardContent className="space-y-3 pt-6">
          <div className="text-2xl font-semibold">
            {correct} / {results.length}{" "}
            {t.lessons.irregularVerbs.correct}
          </div>
          <Button
            onClick={() => {
              setBatch(shuffle(verbs).slice(0, BATCH_SIZE));
              setIndex(0);
              setV2("");
              setV3("");
              setRevealed(false);
              setResults([]);
            }}
          >
            <Sparkles className="h-4 w-4" />
            {t.lessons.irregularVerbs.newBatch}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const current = batch[index];
  const v2OK = answerMatches(v2, current.pastSimple);
  const v3OK = answerMatches(v3, current.pastParticiple);
  const bothOK = v2OK && v3OK;

  const check = () => {
    // Same rule as the disabled Check button — Enter in the first field
    // must not grade an empty participle as wrong.
    if (!v2.trim() || !v3.trim()) return;
    setRevealed(true);
    setResults((r) => [...r, bothOK]);
    useUserStore.getState().trackGoal("verbs", 1);
  };

  const next = () => {
    setIndex((i) => i + 1);
    setV2("");
    setV3("");
    setRevealed(false);
  };

  return (
    <Card className="neon-card">
      <CardHeader>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {index + 1} / {batch.length}
          </span>
          <Badge
            variant="outline"
            className={cn("h-5 text-[10px]", CEFR_LEVEL_COLORS[current.cefrLevel])}
          >
            {current.cefrLevel}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <div className="text-3xl font-semibold tracking-tight">{current.infinitive}</div>
          <p className="mt-1 text-sm text-muted-foreground">{current.germanTranslation}</p>
          {revealed && (
            <p className="mt-2 text-xs text-muted-foreground italic">
              -ing: <span className="font-mono">{presentParticiple(current.infinitive.split("/")[0])}</span>
            </p>
          )}
          {current.note && (
            <p className="mt-1 text-xs italic text-amber-700 dark:text-amber-300">
              💡 {current.note}
            </p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              {t.lessons.irregularVerbs.colPastSimple}
            </label>
            <Input
              autoFocus
              value={v2}
              onChange={(e) => setV2(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !revealed) {
                  e.preventDefault();
                  check();
                }
              }}
              disabled={revealed}
              aria-label={t.a11y.pastSimpleField}
              className={cn(
                revealed && (v2OK ? "border-emerald-500/60" : "border-rose-500/60")
              )}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
            {revealed && !v2OK && (
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                → {current.pastSimple}
              </p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              {t.lessons.irregularVerbs.colPastParticiple}
            </label>
            <Input
              value={v3}
              onChange={(e) => setV3(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !revealed) {
                  e.preventDefault();
                  check();
                } else if (e.key === "Enter" && revealed) {
                  e.preventDefault();
                  next();
                }
              }}
              disabled={revealed}
              aria-label={t.a11y.pastParticipleField}
              className={cn(
                revealed && (v3OK ? "border-emerald-500/60" : "border-rose-500/60")
              )}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
            {revealed && !v3OK && (
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                → {current.pastParticiple}
              </p>
            )}
          </div>
        </div>

        {revealed && (
          <div
            className={cn(
              "flex items-center gap-2 rounded-md border p-3 text-sm",
              bothOK
                ? "border-emerald-500/40 bg-emerald-500/5"
                : "border-rose-500/40 bg-rose-500/5"
            )}
          >
            {bothOK ? (
              <Check className="h-4 w-4 text-emerald-500" />
            ) : (
              <XIcon className="h-4 w-4 text-rose-500" />
            )}
            <span>
              {bothOK
                ? t.lessons.irregularVerbs.bothCorrect
                : t.lessons.irregularVerbs.tryAgain}
            </span>
          </div>
        )}

        <div className="flex justify-end gap-2">
          {!revealed ? (
            <Button onClick={check} disabled={!v2.trim() || !v3.trim()}>
              {t.lessons.irregularVerbs.check}
            </Button>
          ) : (
            <Button onClick={next}>{t.lessons.irregularVerbs.next}</Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
