// Streak tracking — derived purely from ReviewLog timestamps.
// No new schema needed. A "streak day" is any local day with ≥ 1 review.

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
 * Days are bucketed in the LOCAL timezone of the running process.
 *
 * The walk-back from the anchor day allows ONE missed day per
 * `FREEZE_INTERVAL_DAYS` of run length (so a streak of 14 unlocks 2
 * freezes, etc.). A two-day gap still breaks the streak — freezes
 * cover single-day misses only.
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

  // Bucket every timestamp into a "YYYY-MM-DD" key in local time.
  const dayKeys = new Set<string>();
  for (const ts of timestamps) dayKeys.add(toDayKey(ts));

  const sortedDays = Array.from(dayKeys).sort(); // ascending
  const todayKey = toDayKey(now);
  const yesterdayKey = toDayKey(new Date(now.getTime() - 86_400_000));

  const reviewedToday = dayKeys.has(todayKey);

  // Anchor = newest day still inside the live streak. If the user reviewed
  // today, that's the anchor. Otherwise yesterday counts (the day isn't
  // "broken" until midnight rolls past without a session). We also tolerate
  // the day before yesterday as anchor when a freeze covers today's gap.
  let anchorKey: string | null = null;
  if (reviewedToday) {
    anchorKey = todayKey;
  } else if (dayKeys.has(yesterdayKey)) {
    anchorKey = yesterdayKey;
  } else {
    // Today is missed. Look back two days — if reviewed then, today might
    // still be saved by a freeze. The freeze budget is checked below.
    const dayBeforeKey = toDayKey(new Date(now.getTime() - 2 * 86_400_000));
    if (dayKeys.has(dayBeforeKey)) anchorKey = dayBeforeKey;
  }

  let current = 0;
  let freezesUsed = 0;
  let pendingMissedDay = false;

  if (anchorKey) {
    // If the anchor isn't today/yesterday we already burned a freeze
    // for the missing day(s) between anchor and now.
    if (anchorKey !== todayKey && anchorKey !== yesterdayKey) {
      pendingMissedDay = true;
    }

    let cursor = parseDayKey(anchorKey);
    while (true) {
      const key = toDayKey(cursor);
      if (dayKeys.has(key)) {
        current++;
        // Apply any pending missed day BEFORE moving past it: every freeze
        // we owe must fit in the budget unlocked by the streak so far.
        if (pendingMissedDay) {
          const allowed = Math.floor(current / FREEZE_INTERVAL_DAYS);
          if (freezesUsed + 1 > allowed) {
            // Freeze budget exhausted — current is whatever we counted up to here.
            current--; // undo the day we counted before realising we can't bridge
            break;
          }
          freezesUsed++;
          pendingMissedDay = false;
        }
        cursor = new Date(cursor.getTime() - 86_400_000);
      } else {
        // Missed day. We can bridge a single day if the budget allows; a
        // second consecutive missed day always breaks the streak.
        if (pendingMissedDay) break; // two gaps in a row → broken
        pendingMissedDay = true;
        cursor = new Date(cursor.getTime() - 86_400_000);
      }
    }
  }

  // Longest streak (historical maximum, ignoring freezes for simplicity).
  let longest = 0;
  let run = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    const prev = parseDayKey(sortedDays[i - 1]);
    const cur = parseDayKey(sortedDays[i]);
    const diffDays = Math.round((cur.getTime() - prev.getTime()) / 86_400_000);
    if (diffDays === 1) {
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

function toDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseDayKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}
