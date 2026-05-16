export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

export const CEFR_LEVEL_LABELS: Record<CefrLevel, string> = {
  A1: "A1 — Breakthrough",
  A2: "A2 — Waystage",
  B1: "B1 — Threshold",
  B2: "B2 — Vantage",
  C1: "C1 — Effective",
  C2: "C2 — Mastery",
};

export const CEFR_LEVEL_COLORS: Record<CefrLevel, string> = {
  A1: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200",
  A2: "bg-teal-100 text-teal-900 dark:bg-teal-900/40 dark:text-teal-200",
  B1: "bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-200",
  B2: "bg-indigo-100 text-indigo-900 dark:bg-indigo-900/40 dark:text-indigo-200",
  C1: "bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-200",
  C2: "bg-rose-100 text-rose-900 dark:bg-rose-900/40 dark:text-rose-200",
};

export function isCefrLevel(value: unknown): value is CefrLevel {
  return typeof value === "string" && (CEFR_LEVELS as readonly string[]).includes(value);
}
