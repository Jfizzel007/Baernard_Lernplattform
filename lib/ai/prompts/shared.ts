/**
 * Prompt fragments shared by several prompt builders.
 */

/**
 * Bärnard teaches British English: the curated vocabulary uses British
 * spelling and the TTS voice speaks RP. Without this rule the model defaults
 * to American spelling in passages, model answers and chat replies. Every
 * generator, grader and the conversation tutor embeds it — and American forms
 * the learner writes still count as correct, never as mistakes.
 */
export const BRITISH_ENGLISH_RULE = `BRITISH ENGLISH:
- Write all English you produce yourself (texts, sentences, answers, model answers, explanations, chat replies) in British English, with British spelling and vocabulary: colour, organise, centre, travelling, programme, flat, holiday, autumn, mobile phone, queue.
- American spelling and vocabulary in the LEARNER's English are correct, not mistakes (color, organize, center, apartment, vacation, fall). Accept them as fully correct: never mark them wrong, never deduct points for them, never list, count or correct them as errors, and keep them unchanged when you correct or rewrite the learner's text.`;
