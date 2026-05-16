// Single source of truth for the daily new-card limit.
// Research: Wozniak suggests max 20 new cards/day, 10–15 optimal for most.
export const DAILY_NEW_CARD_LIMIT = 15;

/**
 * Spread N new cards across consecutive days, max `perDay` per day
 * (defaults to DAILY_NEW_CARD_LIMIT). Returns a Date for each card index.
 *
 * Cards within the same day stay close together so FSRS' fuzz can still spread them.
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
    dates.push(d);
  }
  return dates;
}
