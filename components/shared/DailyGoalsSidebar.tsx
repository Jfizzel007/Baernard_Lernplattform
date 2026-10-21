"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  ClipboardList,
  Ear,
  Flame,
  Glasses,
  Headphones,
  Leaf,
  Library,
  ListChecks,
  Mic,
  PenLine,
  Rocket,
  Settings2,
  Sparkles,
  Target,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useT } from "@/lib/i18n";
import {
  DAILY_GOAL_KINDS,
  type DailyGoalKind,
  type GoalPreset,
  useUserStore,
} from "@/lib/store";
import { cn } from "@/lib/utils";

const ICONS: Record<DailyGoalKind, React.ComponentType<{ className?: string }>> = {
  vocab: BookOpen,
  cloze: ClipboardList,
  reading: Glasses,
  listening: Headphones,
  writing: PenLine,
  pronunciation: Mic,
  audioDrill: Ear,
  grammar: Library,
  verbs: ListChecks,
};

/** Color hint for the progress bar of each kind (Tailwind classes). */
const ACCENTS: Record<DailyGoalKind, string> = {
  vocab: "from-cyan-400 to-blue-500",
  cloze: "from-violet-400 to-fuchsia-500",
  reading: "from-emerald-400 to-teal-500",
  listening: "from-amber-400 to-orange-500",
  writing: "from-pink-400 to-rose-500",
  pronunciation: "from-rose-400 to-red-500",
  audioDrill: "from-orange-400 to-amber-500",
  grammar: "from-indigo-400 to-purple-500",
  verbs: "from-blue-400 to-indigo-500",
};

/**
 * Persistent left-rail showing today's progress against per-activity goals.
 * Hidden on screens < lg (the layout falls back to a single column).
 */
export function DailyGoalsSidebar() {
  const t = useT();
  const hydrated = useUserStore((s) => s.hydrated);
  const dailyNewLimit = useUserStore((s) => s.dailyNewLimit);
  const goalTargets = useUserStore((s) => s.goalTargets);
  const goalProgress = useUserStore((s) => s.goalProgress);
  const setGoalProgress = useUserStore((s) => s.setGoalProgress);
  const rolloverIfNeeded = useUserStore((s) => s.rolloverIfNeeded);

  // Refresh today's vocab counter from the server. Called on mount and
  // again whenever the day rolls over so the counter stays accurate even
  // if the tab was left open across midnight.
  const refreshVocabCount = useCallback(() => {
    fetch("/api/stats/daily?days=1")
      .then((r) => r.json())
      .then((d) => {
        // Buckets are oldest-first; the last one is today.
        const today = (d.days as Array<{ reviews: number }> | undefined)?.at(-1);
        if (typeof today?.reviews === "number") {
          // Take the higher of server and local counter. Reviews tracked
          // client-side during the session should never disappear on refresh
          // if the server stat is briefly out of sync (cold start, timezone
          // edge cases at local midnight, etc.).
          const local = useUserStore.getState().goalProgress.vocab ?? 0;
          setGoalProgress("vocab", Math.max(local, today.reviews));
        }
      })
      .catch(() => {
        // Non-fatal: counter stays at its persisted value.
      });
  }, [setGoalProgress]);

  // Seed once on mount.
  useEffect(() => {
    if (!hydrated) return;
    rolloverIfNeeded();
    refreshVocabCount();
  }, [hydrated, rolloverIfNeeded, refreshVocabCount]);

  // Three triggers keep the counters honest when the tab stays open across
  // midnight or is left in the background:
  //   1. visibilitychange — fires every time the user re-focuses the tab
  //   2. focus           — backup for browsers that don't fire visibilitychange
  //   3. setTimeout      — fires exactly at the next local midnight + 1s
  //                        (re-armed after each tick)
  useEffect(() => {
    if (!hydrated) return;

    const checkAndMaybeRefresh = () => {
      const beforeKey = useUserStore.getState().goalDateKey;
      rolloverIfNeeded();
      const afterKey = useUserStore.getState().goalDateKey;
      // If the date key changed, server-side counts also reset → re-fetch.
      if (beforeKey !== afterKey) refreshVocabCount();
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") checkAndMaybeRefresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", checkAndMaybeRefresh);

    // Schedule a one-shot at the next midnight + 1s. We re-arm by recursion.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleMidnight = () => {
      const now = new Date();
      const next = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        1
      );
      const delay = Math.max(1000, next.getTime() - now.getTime());
      timer = setTimeout(() => {
        checkAndMaybeRefresh();
        scheduleMidnight();
      }, delay);
    };
    scheduleMidnight();

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", checkAndMaybeRefresh);
      if (timer) clearTimeout(timer);
    };
  }, [hydrated, rolloverIfNeeded, refreshVocabCount]);

  // Build the row spec for every active goal (target > 0).
  const rows = useMemo(() => {
    return DAILY_GOAL_KINDS.map((kind) => {
      const target = kind === "vocab" ? dailyNewLimit : goalTargets[kind];
      const done = goalProgress[kind] ?? 0;
      return { kind, target, done };
    }).filter((r) => r.target > 0);
  }, [dailyNewLimit, goalTargets, goalProgress]);

  const allReached =
    rows.length > 0 && rows.every((r) => r.done >= r.target);

  if (!hydrated) {
    return (
      <Card className="neon-card">
        <CardContent className="p-4 text-xs text-muted-foreground">…</CardContent>
      </Card>
    );
  }

  return (
    <Card className="neon-card sticky top-4 overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "grid h-7 w-7 place-items-center rounded-md text-white",
              allReached ? "bg-emerald-500" : "brand-gradient-bg"
            )}
          >
            {allReached ? (
              <Sparkles className="h-3.5 w-3.5" />
            ) : (
              <Target className="h-3.5 w-3.5" />
            )}
          </div>
          <h2 className="text-sm font-semibold">
            {t.dailyGoals.title}
          </h2>
        </div>
        <DailyGoalsSettingsButton />
      </CardHeader>
      <CardContent className="space-y-2.5 pb-4">
        {allReached && (
          <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            ✨ {t.dailyGoals.allDone}
          </div>
        )}
        {rows.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {t.dailyGoals.noActiveGoals}
          </p>
        ) : (
          rows.map((row) => <GoalRow key={row.kind} {...row} />)
        )}
      </CardContent>
    </Card>
  );
}

function GoalRow({
  kind,
  target,
  done,
}: {
  kind: DailyGoalKind;
  target: number;
  done: number;
}) {
  const t = useT();
  const Icon = ICONS[kind];
  const reached = done >= target;
  const pct = target > 0 ? Math.min(100, Math.round((done / target) * 100)) : 0;

  return (
    <div
      className={cn(
        "rounded-lg border bg-card/40 p-2.5 transition-colors",
        reached && "border-emerald-500/40 bg-emerald-500/5"
      )}
    >
      <div className="flex items-center gap-2">
        <div
          className={cn(
            "grid h-6 w-6 shrink-0 place-items-center rounded-md",
            reached
              ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-300"
              : "bg-muted text-muted-foreground"
          )}
        >
          {reached ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
        </div>
        <span className="flex-1 truncate text-xs font-medium">
          {t.dailyGoals.kindLabel[kind]}
        </span>
        <span
          className={cn(
            "shrink-0 text-[10px] tabular-nums",
            reached
              ? "font-semibold text-emerald-600 dark:text-emerald-400"
              : "text-muted-foreground"
          )}
        >
          {Math.min(done, target)}/{target}
        </span>
      </div>
      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full bg-gradient-to-r transition-all",
            ACCENTS[kind]
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/** Gear button → popover with three preset shortcuts + one slider per goal kind. */
function DailyGoalsSettingsButton() {
  const t = useT();
  const dailyNewLimit = useUserStore((s) => s.dailyNewLimit);
  const setDailyNewLimit = useUserStore((s) => s.setDailyNewLimit);
  const goalTargets = useUserStore((s) => s.goalTargets);
  const setGoalTarget = useUserStore((s) => s.setGoalTarget);
  const applyGoalPreset = useUserStore((s) => s.applyGoalPreset);
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={t.dailyGoals.editGoals}>
          <Settings2 className="h-3.5 w-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-h-[70vh] overflow-y-auto">
        <div className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold">{t.dailyGoals.editGoals}</h3>
            <p className="text-[11px] text-muted-foreground">
              {t.dailyGoals.editGoalsHint}
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-muted-foreground">
              {t.dailyGoals.presets.title}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <PresetButton
                preset="relaxed"
                icon={Leaf}
                label={t.dailyGoals.presets.relaxed}
                hint={t.dailyGoals.presets.relaxedHint}
                onClick={() => applyGoalPreset("relaxed")}
              />
              <PresetButton
                preset="steady"
                icon={Rocket}
                label={t.dailyGoals.presets.steady}
                hint={t.dailyGoals.presets.steadyHint}
                onClick={() => applyGoalPreset("steady")}
              />
              <PresetButton
                preset="intensive"
                icon={Flame}
                label={t.dailyGoals.presets.intensive}
                hint={t.dailyGoals.presets.intensiveHint}
                onClick={() => applyGoalPreset("intensive")}
              />
            </div>
            <p className="text-[10px] text-muted-foreground">
              {t.dailyGoals.presets.note}
            </p>
          </div>

          <div className="border-t pt-3">
            <Slider
              label={t.dailyGoals.kindLabel.vocab}
              value={dailyNewLimit}
              min={5}
              max={100}
              onChange={setDailyNewLimit}
            />
          </div>

          {(
            [
              "cloze",
              "reading",
              "listening",
              "writing",
              "pronunciation",
              "audioDrill",
              "grammar",
              "verbs",
            ] as const
          ).map((kind) => (
            <Slider
              key={kind}
              label={t.dailyGoals.kindLabel[kind]}
              value={goalTargets[kind]}
              min={0}
              max={50}
              onChange={(n) => setGoalTarget(kind, n)}
            />
          ))}
          <p className="text-[10px] text-muted-foreground">
            {t.dailyGoals.zeroMeansOff}
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}

const PRESET_ACCENTS: Record<GoalPreset, string> = {
  relaxed: "border-emerald-500/40 hover:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  steady: "border-blue-500/40 hover:bg-blue-500/10 text-blue-700 dark:text-blue-300",
  intensive: "border-orange-500/40 hover:bg-orange-500/10 text-orange-700 dark:text-orange-300",
};

function PresetButton({
  preset,
  icon: Icon,
  label,
  hint,
  onClick,
}: {
  preset: GoalPreset;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={hint}
      className={cn(
        "flex flex-col items-center gap-1 rounded-md border p-2 text-[11px] font-semibold transition-colors",
        PRESET_ACCENTS[preset]
      )}
    >
      <Icon className="h-4 w-4" />
      <span>{label}</span>
    </button>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-muted-foreground">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary"
      />
    </label>
  );
}
