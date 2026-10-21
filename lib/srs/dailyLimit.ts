// Single source of truth for the daily new-card limit.
// Research: Wozniak suggests max 20 new cards/day, 10–15 optimal for most.
export const DAILY_NEW_CARD_LIMIT = 15;

/**
 * Spread N new cards across consecutive days, max `perDay` per day
 * (defaults to DAILY_NEW_CARD_LIMIT). Returns a Date for each card index.
 *
 * Cards within the same day get a small random minute-level offset so they
 * don't all become due at the exact same instant — that lets the queue sort
 * naturally instead of all flooding in together. The offset goes BACKWARDS:
 * day-0 cards must be due right away, not up to an hour after the import.
 */
export function staggerDueDates(
  count: number,
  start: Date = new Date(),
  perDay: number = DAILY_NEW_CARD_LIMIT
): Date[] {
  const safePerDay = Math.max(1, Math.round(perDay));
  const dates: Date[] = [];
  const day0 = new Date(start);
  day0.setHours(start.getHours(), start.getMinutes(), 0, 0);
  for (let i = 0; i < count; i++) {
    const dayOffset = Math.floor(i / safePerDay);
    const d = new Date(day0);
    d.setDate(d.getDate() + dayOffset);
    // 0–59 minutes earlier so same-day cards don't share a due-timestamp
    // down to the second (and today's batch is due immediately).
    d.setMinutes(d.getMinutes() - Math.floor(Math.random() * 60));
    dates.push(d);
  }
  return dates;
}
