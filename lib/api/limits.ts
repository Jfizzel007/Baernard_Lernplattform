/**
 * Upper bounds for user-supplied values that get persisted or forwarded to
 * an AI provider.
 *
 * Why this exists: registration is (or may again be) open, and every account
 * shares one 500 MB Supabase database. Without caps a single account could
 * fill it with oversized rows, or push huge prompts through someone's own
 * key by accident (a pasted book in the chat box). The limits are far above
 * anything the UI produces, so normal use never hits them.
 */
export const LIMITS = {
  chatMessage: 4_000,
  /** Free-text topic or custom roleplay scenario stored on a conversation. */
  conversationTopic: 2_000,
  conversationTitle: 200,
  vocabWord: 100,
  /** translation / definition / example sentence. */
  vocabField: 2_000,
  tagCount: 20,
  tagLength: 40,
  /** A DALL-E 1024² PNG as base64 data URL is ~1.5–3 MB. */
  imageUrl: 4_000_000,
  savedTextsPerUser: 500,
  apiKey: 512,
  /** Free text sent to Claude for grading (writing task, voice-journal transcript). */
  writingText: 6_000,
  /** One learner answer in a test / translation / cloze set. */
  answer: 300,
  /** Max number of answers in one graded set. */
  answerCount: 50,
  /** Text a keyword list is extracted from (reader texts go up to 50k). */
  keywordSourceText: 20_000,
  /** Short generator inputs: topic, grammar focus, context sentence. */
  promptField: 300,
  /** Focus words passed to a generator. */
  focusWordCount: 30,
} as const;

/**
 * Validates an array of learner answers: an array of at most
 * LIMITS.answerCount strings, each at most LIMITS.answer characters.
 */
export function isAcceptableAnswers(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= LIMITS.answerCount &&
    value.every((a) => typeof a === "string" && a.length <= LIMITS.answer)
  );
}

/** True when `value` is a string longer than `max` characters. */
export function exceeds(value: unknown, max: number): boolean {
  return typeof value === "string" && value.length > max;
}

/** Standard 413 response for an over-long field. */
export function tooLong(field: string, max: number): Response {
  return Response.json(
    { error: `${field} exceeds ${max} characters` },
    { status: 413 }
  );
}

const IMAGE_DATA_URL = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;

/**
 * Card images are either the base64 data URL /api/vocab/image returns or a
 * plain https URL. Anything else (javascript:, data:text/html, megabytes of
 * junk) is rejected before it reaches the database.
 */
export function isAcceptableImageUrl(value: unknown): value is string | null {
  if (value === null) return true;
  if (typeof value !== "string" || value.length > LIMITS.imageUrl) return false;
  if (value.startsWith("https://")) return true;
  return IMAGE_DATA_URL.test(value);
}

/** Tags must be a short array of short strings (or null to clear). */
export function isAcceptableTags(value: unknown): value is string[] | null {
  if (value === null) return true;
  return (
    Array.isArray(value) &&
    value.length <= LIMITS.tagCount &&
    value.every((t) => typeof t === "string" && t.length <= LIMITS.tagLength)
  );
}
