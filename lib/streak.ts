// Streak tracking — derived purely from ReviewLog timestamps.
// No new schema needed. A "streak day" is any German calendar day with ≥ 1
// review (see lib/time.ts — the server itself runs in UTC).

import { dayKey, daysBetween, shiftDayKey } from "@/lib/time";

export interface StreakSnapshot {
  current: number;        // consecutive days ending today (or yesterday if not yet reviewed today)
  longest: number;        // best streak ever
  reviewedToday: boolean; // has the user already reviewed today?
  totalDays: number;      // total distinct days with at least one review
  /** How many freezes were "spent" during the current streak window. */
  freezesUsed?: number;
  /** Freezes still available before the streak would actually break. */
  freezesAvailable?: number;
}

/**
 * Streak-freeze policy: each completed run of FREEZE_INTERVAL_DAYS
 * unlocks one freeze. A "freeze" lets the user skip a single day
 * inside the streak without losing it. Multi-day gaps still break.
 *
 * Default = 1 freeze per 7-day stretch (i.e. one rest day a week).
 */
export const FREEZE_INTERVAL_DAYS = 7;

/**
 * Compute the streak from a list of review timestamps (any order).
 *
 * Walks the calendar chronologically from the first review day to today:
 *   - a reviewed day extends the run;
 *   - a single missed day is bridged when the run has already earned an
 *     unused freeze (one per FREEZE_INTERVAL_DAYS reviewed days);
 *   - otherwise — or on a second missed day in a row — the run resets.
 * Today never breaks the streak: until midnight it is still open.
 */
export function computeStreak(timestamps: Date[], now: Date = new Date()): StreakSnapshot {
  if (timestamps.length === 0) {
    return {
      current: 0,
      longest: 0,
      reviewedToday: false,
      totalDays: 0,
      freezesUsed: 0,
      freezesAvailable: 0,
    };
  }

  const dayKeys = new Set<string>();
  for (const ts of timestamps) dayKeys.add(dayKey(ts));

  const sortedDays = Array.from(dayKeys).sort(); // ascending
  const todayKey = dayKey(now);
  const reviewedToday = dayKeys.has(todayKey);

  let current = 0;
  let freezesUsed = 0;
  let missedPrevious = false;
  for (let key = sortedDays[0]; key <= todayKey; key = shiftDayKey(key, 1)) {
    if (dayKeys.has(key)) {
      current++;
      missedPrevious = false;
      continue;
    }
    if (key === todayKey) break; // not reviewed yet today — still open
    const earned = Math.floor(current / FREEZE_INTERVAL_DAYS);
    if (!missedPrevious && earned - freezesUsed >= 1) {
      freezesUsed++;
    } else {
      current = 0;
      freezesUsed = 0;
    }
    missedPrevious = true;
  }

  // Longest streak (historical maximum, ignoring freezes for simplicity).
  let longest = 0;
  let run = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    if (daysBetween(sortedDays[i - 1], sortedDays[i]) === 1) {
      run++;
    } else {
      if (run > longest) longest = run;
      run = 1;
    }
  }
  if (run > longest) longest = run;

  const freezesAvailable = Math.max(
    0,
    Math.floor(current / FREEZE_INTERVAL_DAYS) - freezesUsed
  );

  return {
    current,
    longest: Math.max(longest, current),
    reviewedToday,
    totalDays: dayKeys.size,
    freezesUsed,
    freezesAvailable,
  };
}
