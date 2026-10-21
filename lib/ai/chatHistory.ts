/** How many stored turns of a conversation are replayed to the model. */
export const CHAT_HISTORY_LIMIT = 30;

/**
 * Turns a newest-first slice of stored messages into the history the model
 * sees: the most recent `limit` turns, in chronological order, starting on a
 * user turn (the Messages API rejects a history that opens with the
 * assistant).
 *
 * Callers must query newest-first — querying oldest-first with a `take`
 * would replay the *start* of a long conversation and drop everything the
 * learner said recently.
 */
export function recentTurns<T extends { role: string }>(
  newestFirst: T[],
  limit: number = CHAT_HISTORY_LIMIT
): T[] {
  const turns = newestFirst.slice(0, limit).reverse();
  const firstUser = turns.findIndex((m) => m.role !== "assistant");
  return firstUser === -1 ? [] : turns.slice(firstUser);
}
