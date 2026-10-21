"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CEFR_LEVELS, type CefrLevel } from "@/lib/cefr";

// Theme order in this list = visual order in the picker, grouped by tone:
//   light  → vibrant, paper
//   medium → sunset, forest
//   dark   → galaxy, cyberpunk
export const THEMES = [
  "vibrant",
  "paper",
  "sunset",
  "forest",
  "galaxy",
  "cyberpunk",
] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_LABELS: Record<Theme, string> = {
  vibrant: "Vibrant",
  paper: "Paper",
  sunset: "Sunset",
  forest: "Forest",
  galaxy: "Galaxy",
  cyberpunk: "Cyberpunk",
};

export const THEME_TAGLINES: Record<Theme, string> = {
  vibrant: "Bright, colorful, modern",
  paper: "Warm, calm, like aged paper",
  sunset: "Dusky warmth, golden hour",
  forest: "Forest & moss, calming",
  galaxy: "Deep space & nebula",
  cyberpunk: "Neon · scanlines · grid",
};

// Themes that use Tailwind's `dark:` utilities (i.e. ones whose primary
// chrome reads as dark mode). Sunset/forest/paper stay in light mode.
const DARK_THEMES: Theme[] = ["galaxy", "cyberpunk"];

export function applyThemeToDocument(theme: Theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle("dark", DARK_THEMES.includes(theme));
}

// Languages live in this module too, to avoid a circular dep with lib/i18n.
export const LANGUAGES = ["de", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

export const TTS_VOICES = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"] as const;
export type TtsVoice = (typeof TTS_VOICES)[number];

/** Audio playback / TTS preferences. */
export const TTS_SPEEDS = [0.5, 0.75, 1.0, 1.25, 1.5] as const;
export type TtsSpeed = (typeof TTS_SPEEDS)[number];
export const TTS_ACCENTS = ["us", "uk"] as const;
export type TtsAccent = (typeof TTS_ACCENTS)[number];

// ─── Daily goals ──────────────────────────────────────────────────────────
//
// Each goal is a separate counter that increments when the user completes
// one unit of that activity. A target of 0 means "goal disabled" — that
// row is hidden in the sidebar.
//
// `vocab` is special: its target mirrors `dailyNewLimit` (so the existing
// settings slider stays the single source of truth for the daily reviewer).
// All other goals have their own configurable target.

export const DAILY_GOAL_KINDS = [
  "vocab",
  "cloze",
  "reading",
  "listening",
  "writing",
  "pronunciation",
  "audioDrill",
  "grammar",
  "verbs",
] as const;
export type DailyGoalKind = (typeof DAILY_GOAL_KINDS)[number];

/** Default targets — sensible starting point, all editable in the sidebar dialog. */
export const DEFAULT_GOAL_TARGETS: Record<Exclude<DailyGoalKind, "vocab">, number> = {
  cloze: 5,
  reading: 0,
  listening: 0,
  writing: 0,
  pronunciation: 0,
  audioDrill: 0,
  grammar: 10,
  verbs: 10,
};

/**
 * Three curated learning intensities. Vocab (`dailyNewLimit`) is intentionally
 * NOT included — the user adjusts it independently because the right value
 * depends on their level and which words they already know.
 *
 * Tempos are calibrated for total daily time investment:
 *   relaxed   ≈ 30 min/day
 *   steady    ≈ 60 min/day
 *   intensive ≈ 90–120 min/day
 *
 * Reasoning behind each row is documented in chat — TL;DR: variety beats
 * intensity, listening + pronunciation reinforce each other, one writing
 * piece per day is the sweet spot before fatigue.
 */
export const GOAL_PRESETS: Record<
  "relaxed" | "steady" | "intensive",
  Record<Exclude<DailyGoalKind, "vocab">, number>
> = {
  relaxed: {
    cloze: 5,
    reading: 1,
    listening: 1,
    writing: 0,
    pronunciation: 0,
    audioDrill: 0,
    grammar: 5,
    verbs: 5,
  },
  steady: {
    cloze: 10,
    reading: 1,
    listening: 2,
    writing: 1,
    pronunciation: 5,
    audioDrill: 5,
    grammar: 10,
    verbs: 10,
  },
  intensive: {
    cloze: 15,
    reading: 2,
    listening: 3,
    writing: 1,
    pronunciation: 10,
    audioDrill: 10,
    grammar: 15,
    verbs: 10,
  },
};
export type GoalPreset = keyof typeof GOAL_PRESETS;

/** Returns YYYY-MM-DD for the user's local timezone. Used to detect day rollovers. */
export function localDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

interface UserStore {
  cefrLevel: CefrLevel;
  setCefrLevel: (level: CefrLevel) => void;
  ttsEnabled: boolean;
  setTtsEnabled: (enabled: boolean) => void;
  ttsVoice: TtsVoice;
  setTtsVoice: (voice: TtsVoice) => void;
  ttsSpeed: TtsSpeed;
  setTtsSpeed: (speed: TtsSpeed) => void;
  ttsAccent: TtsAccent;
  setTtsAccent: (accent: TtsAccent) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  language: Language;
  setLanguage: (language: Language) => void;
  /** Daily new-card cap for the FSRS reviewer. Doubles as the `vocab` daily goal target. */
  dailyNewLimit: number;
  setDailyNewLimit: (n: number) => void;
  /** Onboarding tour completion flag. */
  onboardingDone: boolean;
  setOnboardingDone: (done: boolean) => void;
  /** Reverse review mode — show translation, type the English word. */
  reverseReview: boolean;
  setReverseReview: (v: boolean) => void;
  hydrated: boolean;
  setHydrated: (h: boolean) => void;

  // ─── Daily goals ─────────────────────────────────────────────────────
  /** Per-kind targets (excluding `vocab`, which mirrors dailyNewLimit). */
  goalTargets: Record<Exclude<DailyGoalKind, "vocab">, number>;
  setGoalTarget: (kind: Exclude<DailyGoalKind, "vocab">, n: number) => void;
  /** Apply a curated tempo preset (overwrites all non-vocab targets at once). */
  applyGoalPreset: (preset: GoalPreset) => void;
  /** Today's progress per kind. Auto-resets when `goalDateKey` no longer matches today. */
  goalProgress: Record<DailyGoalKind, number>;
  goalDateKey: string;
  /** Increment a counter by `n` (default 1). Auto-resets if the date has changed. */
  trackGoal: (kind: DailyGoalKind, n?: number) => void;
  /** Manually set a counter (used to seed `vocab` from server-side counts). */
  setGoalProgress: (kind: DailyGoalKind, n: number) => void;
  /** Force a daily-rollover check. Safe to call repeatedly. */
  rolloverIfNeeded: () => void;
  /** First-launch Cambridge auto-import has been attempted (so we don't try every load). */
  cambridgeAutoImportDone: boolean;
  setCambridgeAutoImportDone: (v: boolean) => void;

  // ─── Cached weakness diagnostic ──────────────────────────────────────
  /**
   * Last successfully fetched mistake-patterns report. Cached client-side
   * so the home dashboard can show the top weaknesses without burning a
   * Claude call on every page load. Refreshed at most every 6 hours
   * (or on explicit user action). `null` + non-zero fetchedAt = "checked,
   * not enough corrections yet" — also cached.
   */
  weaknessReport: { totalMistakes: number; patterns: WeaknessPattern[]; summary: string } | null;
  weaknessReportFetchedAt: number; // epoch ms
  setWeaknessReport: (
    report: { totalMistakes: number; patterns: WeaknessPattern[]; summary: string } | null
  ) => void;

  // ─── Grammar skill tree ──────────────────────────────────────────────
  /** Per-topic drill counter (topicId → times drilled). Used for the
   *  skill-tree mastery tinting on the GrammarReference page. */
  topicDrills: Record<string, number>;
  bumpTopicDrill: (topicId: string) => void;

  // ─── Account binding ─────────────────────────────────────────────────
  /** Supabase user id the persisted learning data belongs to. */
  ownerId: string | null;
  /**
   * Called with the signed-in user id. A different account on the same
   * browser gets fresh user-scoped state (goals, progress, weakness report
   * …) instead of inheriting the previous user's; device preferences
   * (theme, language, voice) stay.
   */
  bindOwner: (userId: string) => void;
  /** Wipe all user-scoped state (account deletion). */
  clearUserData: () => void;
  /** Sign-out: drop the cached weakness report — it quotes the learner's own sentences. */
  clearSensitiveCache: () => void;
}

export interface WeaknessPattern {
  category: string;
  count: number;
  description: string;
  examples: string[];
  fix: string;
}

/** Cache freshness window for the weakness diagnostic. */
export const WEAKNESS_CACHE_MS = 6 * 60 * 60 * 1000; // 6h

const ZERO_PROGRESS: Record<DailyGoalKind, number> = {
  vocab: 0,
  cloze: 0,
  reading: 0,
  listening: 0,
  writing: 0,
  pronunciation: 0,
  audioDrill: 0,
  grammar: 0,
  verbs: 0,
};

/**
 * State that belongs to one learner, as opposed to device preferences.
 * Reset whenever a different account signs in on this browser.
 */
function userScopedDefaults() {
  return {
    cefrLevel: "B1" as CefrLevel,
    dailyNewLimit: 15,
    onboardingDone: false,
    reverseReview: false,
    goalTargets: { ...DEFAULT_GOAL_TARGETS },
    goalProgress: { ...ZERO_PROGRESS },
    goalDateKey: localDateKey(),
    cambridgeAutoImportDone: false,
    weaknessReport: null,
    weaknessReportFetchedAt: 0,
    topicDrills: {},
  };
}

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      cefrLevel: "B1",
      setCefrLevel: (cefrLevel) => {
        if ((CEFR_LEVELS as readonly string[]).includes(cefrLevel)) {
          set({ cefrLevel });
        }
      },
      ttsEnabled: false,
      setTtsEnabled: (ttsEnabled) => set({ ttsEnabled }),
      ttsVoice: "nova",
      setTtsVoice: (ttsVoice) => {
        if ((TTS_VOICES as readonly string[]).includes(ttsVoice)) {
          set({ ttsVoice });
        }
      },
      ttsSpeed: 1.0,
      setTtsSpeed: (ttsSpeed) => {
        if ((TTS_SPEEDS as readonly number[]).includes(ttsSpeed)) {
          set({ ttsSpeed });
        }
      },
      ttsAccent: "us",
      setTtsAccent: (ttsAccent) => {
        if ((TTS_ACCENTS as readonly string[]).includes(ttsAccent)) {
          set({ ttsAccent });
        }
      },
      dailyNewLimit: 15,
      setDailyNewLimit: (n) => {
        const clamped = Math.max(5, Math.min(100, Math.round(n)));
        set({ dailyNewLimit: clamped });
      },
      onboardingDone: false,
      setOnboardingDone: (onboardingDone) => set({ onboardingDone }),
      reverseReview: false,
      setReverseReview: (reverseReview) => set({ reverseReview }),
      theme: "cyberpunk",
      setTheme: (theme) => {
        if ((THEMES as readonly string[]).includes(theme)) {
          applyThemeToDocument(theme);
          set({ theme });
        }
      },
      language: "de",
      setLanguage: (language) => {
        if ((LANGUAGES as readonly string[]).includes(language)) {
          set({ language });
        }
      },
      hydrated: false,
      setHydrated: (hydrated) => set({ hydrated }),

      // Daily goals
      goalTargets: { ...DEFAULT_GOAL_TARGETS },
      setGoalTarget: (kind, n) => {
        const clamped = Math.max(0, Math.min(100, Math.round(n)));
        set((s) => ({ goalTargets: { ...s.goalTargets, [kind]: clamped } }));
      },
      applyGoalPreset: (preset) => {
        const targets = GOAL_PRESETS[preset];
        if (!targets) return;
        set({ goalTargets: { ...targets } });
      },
      goalProgress: { ...ZERO_PROGRESS },
      goalDateKey: localDateKey(),
      trackGoal: (kind, n = 1) => {
        get().rolloverIfNeeded();
        set((s) => ({
          goalProgress: {
            ...s.goalProgress,
            [kind]: (s.goalProgress[kind] ?? 0) + n,
          },
        }));
      },
      setGoalProgress: (kind, n) => {
        get().rolloverIfNeeded();
        set((s) => ({
          goalProgress: {
            ...s.goalProgress,
            [kind]: Math.max(0, Math.round(n)),
          },
        }));
      },
      rolloverIfNeeded: () => {
        const today = localDateKey();
        if (get().goalDateKey !== today) {
          set({ goalDateKey: today, goalProgress: { ...ZERO_PROGRESS } });
        }
      },
      cambridgeAutoImportDone: false,
      setCambridgeAutoImportDone: (cambridgeAutoImportDone) =>
        set({ cambridgeAutoImportDone }),

      weaknessReport: null,
      weaknessReportFetchedAt: 0,
      // Stamp the time even for `null` ("too few corrections") so that result
      // is cached too — otherwise every Home visit re-triggers a paid analysis.
      setWeaknessReport: (weaknessReport) =>
        set({
          weaknessReport,
          weaknessReportFetchedAt: Date.now(),
        }),

      topicDrills: {},
      bumpTopicDrill: (topicId) =>
        set((s) => ({
          topicDrills: {
            ...s.topicDrills,
            [topicId]: (s.topicDrills[topicId] ?? 0) + 1,
          },
        })),

      ownerId: null,
      bindOwner: (userId) => {
        const { ownerId } = get();
        if (ownerId === userId) return;
        // A snapshot from before accounts were tracked belongs to whoever
        // has been using this browser — adopt it instead of wiping it.
        if (ownerId === null) {
          set({ ownerId: userId });
          return;
        }
        set({ ...userScopedDefaults(), ownerId: userId });
      },
      clearUserData: () => set({ ...userScopedDefaults(), ownerId: null }),
      clearSensitiveCache: () => set({ weaknessReport: null, weaknessReportFetchedAt: 0 }),
    }),
    {
      name: "fluentpath-user",
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
        if (state?.theme) applyThemeToDocument(state.theme);
        // Roll over daily counters if the persisted snapshot is from yesterday.
        state?.rolloverIfNeeded();
      },
    }
  )
);
