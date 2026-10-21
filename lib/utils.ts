import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Fisher-Yates shuffle — unbiased, in-place via a copy. Use instead of
 * `arr.sort(() => Math.random() - 0.5)`, which is famously non-uniform.
 */
export function shuffle<T>(arr: readonly T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * "vor 3 Tagen" / "in 2 Stunden" in the UI language. Works for past
 * timestamps (conversations, saved texts) and future ones (next review) —
 * the old version treated every future date as "just now".
 */
export function formatRelative(date: Date | string, locale: string = "de"): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const seconds = Math.trunc((d.getTime() - Date.now()) / 1000);
  const abs = Math.abs(seconds);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (abs < 60) return rtf.format(0, "second");
  if (abs < 3600) return rtf.format(Math.trunc(seconds / 60), "minute");
  if (abs < 86_400) return rtf.format(Math.trunc(seconds / 3600), "hour");
  if (abs < 7 * 86_400) return rtf.format(Math.trunc(seconds / 86_400), "day");
  return d.toLocaleDateString(locale);
}
