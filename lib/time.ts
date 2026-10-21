/**
 * Calendar-day helpers pinned to the learners' time zone.
 *
 * The server runs in UTC (Vercel fra1) while every learner lives on German
 * time. "Today", streak days and the daily chart buckets must follow the
 * German calendar — bucketing with the process-local clock would file a
 * review at 00:30 CEST under the previous day.
 *
 * Day keys are "YYYY-MM-DD" strings. Arithmetic on them is pure calendar
 * math (via UTC dates), so DST switches never skip or double a day.
 */
export const APP_TIME_ZONE = "Europe/Berlin";

const partsFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: APP_TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function zonedParts(d: Date): Record<"year" | "month" | "day" | "hour" | "minute" | "second", number> {
  const p = { year: 0, month: 0, day: 0, hour: 0, minute: 0, second: 0 };
  for (const { type, value } of partsFormat.formatToParts(d)) {
    if (type in p) p[type as keyof typeof p] = Number(value);
  }
  return p;
}

/** "YYYY-MM-DD" of the German calendar day containing `d`. */
export function dayKey(d: Date): string {
  const { year, month, day } = zonedParts(d);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** The day key `days` calendar days after (negative: before) `key`. */
export function shiftDayKey(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Whole calendar days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: string, to: string): number {
  const [y1, m1, d1] = from.split("-").map(Number);
  const [y2, m2, d2] = to.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

/** Offset of German local time from UTC at instant `d`, in ms (+1h or +2h). */
function offsetMs(d: Date): number {
  const p = zonedParts(d);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(d.getTime() / 1000) * 1000;
}

/** The instant at which German calendar day `key` begins. */
export function startOfDayKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  const utcMidnight = Date.UTC(y, m - 1, d);
  // First guess uses the offset at UTC midnight; re-measure at the guess so
  // a DST switch between the two instants can't leave us an hour off.
  const guess = utcMidnight - offsetMs(new Date(utcMidnight));
  return new Date(utcMidnight - offsetMs(new Date(guess)));
}

/** Start of the German calendar day containing `d` (default: now). */
export function startOfDay(d: Date = new Date()): Date {
  return startOfDayKey(dayKey(d));
}
