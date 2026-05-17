// Single source of truth for the daily new-card limit.
// Research: Wozniak suggests max 20 new cards/day, 10–15 optimal for most.
export const DAILY_NEW_CARD_LIMIT = 15;

/**
 * Spread N new cards across consecutive days, max `perDay` per day
 * (defaults to DAILY_NEW_CARD_LIMIT). Returns a Date for each card index.
 *
 * Cards within the same day get a small random minute-level offset so they
 * don't all become due at the exact same instant — that lets the queue sort
 * naturally instead of all flooding in together.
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
    // 0–59 minute random offset within the day so same-day cards don't share a
    // due-timestamp down to the second.
    d.setMinutes(d.getMinutes() + Math.floor(Math.random() * 60));
    dates.push(d);
  }
  return dates;
}
