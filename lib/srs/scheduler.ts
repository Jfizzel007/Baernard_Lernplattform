import {
  fsrs,
  generatorParameters,
  Rating,
  type Card,
  type Grade,
  createEmptyCard,
} from "ts-fsrs";

export type SrsRating = 1 | 2 | 3 | 4; // Again, Hard, Good, Easy

const fsrsInstance = fsrs(generatorParameters({ enable_fuzz: true }));

const RATING_MAP: Record<SrsRating, Grade> = {
  1: Rating.Again as Grade,
  2: Rating.Hard as Grade,
  3: Rating.Good as Grade,
  4: Rating.Easy as Grade,
};

export function createNewCard(now: Date = new Date()): Card {
  return createEmptyCard(now);
}

export interface ScheduleResult {
  card: Card;
  nextReviewAt: Date;
}

export function scheduleNext(
  state: Card,
  rating: SrsRating,
  now: Date = new Date()
): ScheduleResult {
  const result = fsrsInstance.next(state, now, RATING_MAP[rating]);
  const nextCard = result.card;
  return {
    card: nextCard,
    nextReviewAt: nextCard.due,
  };
}

export function serializeCard(card: Card): string {
  return JSON.stringify(card);
}

export function deserializeCard(raw: string): Card {
  const parsed = JSON.parse(raw);
  // Dates serialize to ISO strings — revive them.
  if (parsed.due) parsed.due = new Date(parsed.due);
  if (parsed.last_review) parsed.last_review = new Date(parsed.last_review);
  return parsed as Card;
}

export const RATING_LABELS: Record<SrsRating, string> = {
  1: "Again",
  2: "Hard",
  3: "Good",
  4: "Easy",
};

export interface IntervalPreview {
  /** Days until next review for each rating, rounded to whole days (0 = today). */
  again: number;
  hard: number;
  good: number;
  easy: number;
}

/** Pre-compute the next interval (in days) for all 4 ratings. Pure function. */
export function previewIntervals(state: Card, now: Date = new Date()): IntervalPreview {
  const day = 86_400_000;
  const compute = (rating: SrsRating): number => {
    const result = scheduleNext(state, rating, now);
    return Math.max(0, Math.round((result.nextReviewAt.getTime() - now.getTime()) / day));
  };
  return {
    again: compute(1),
    hard: compute(2),
    good: compute(3),
    easy: compute(4),
  };
}
