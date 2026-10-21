import type { CefrLevel } from "@/lib/cefr";
import { BRITISH_ENGLISH_RULE } from "./shared";

/**
 * Voice journal feedback: the user records 30s–2min of free speech, we
 * transcribe via Whisper, then ask Claude for short, structured coaching
 * feedback as a German-speaking English teacher would.
 *
 * Tone is critical: encouraging first, then concrete fixes — never the
 * other way round. Adults give up if every reply opens with criticism.
 */

export interface VoiceJournalFeedback {
  /** 1-line German encouragement headline. */
  headline: string;
  /** 0..1 — overall fluency/grammar score. */
  overallScore: number;
  /** Short German one-liner with the strongest aspect. */
  strongest: string;
  /** Up to 3 specific issues, each with the original phrase + a corrected version. */
  issues: Array<{
    original: string;
    corrected: string;
    /** German one-line explanation of the rule/pattern. */
    explanation: string;
  }>;
  /** Up to 3 vocabulary suggestions: an upgrade for a phrase the user used. */
  vocabUpgrades: Array<{
    youUsed: string;
    couldSay: string;
    nuance: string;
  }>;
  /** German one-line summary of the single most important thing to work on next. */
  nextFocus: string;
}

export function buildVoiceJournalPrompt(args: {
  level: CefrLevel;
  transcript: string;
  nativeLanguage?: string;
}): string {
  const native = args.nativeLanguage ?? process.env.NATIVE_LANGUAGE ?? "German";
  return `You are a warm, experienced English teacher giving feedback to a CEFR ${args.level} learner whose native language is ${native}.

The learner recorded a free-speech voice journal (talking about their day, an opinion, anything). Whisper transcribed it; the transcript may contain typos and Whisper's punctuation guesses. Treat the transcript as a fair record of what was actually said. Spelling, capitalisation and punctuation come from the transcription, not from the learner — never report them as issues.

${BRITISH_ENGLISH_RULE}

Transcript:
"""
${args.transcript}
"""

Your job: give feedback that is

1) ENCOURAGING — open with one positive observation in ${native}
2) HONEST — point out the 1-3 most important issues; ignore tiny stuff
3) ACTIONABLE — every fix shows the original phrase + the better version + a one-line explanation
4) USEFUL — suggest 1-3 vocab upgrades where they used a basic phrase but could level up

Output STRICT JSON only:
{
  "headline": "${native} 1-line encouraging headline (e.g. the ${native} for 'Strong start — your past simple is solid!').",
  "overallScore": 0.7,
  "strongest": "${native} one-liner naming the best aspect (grammar topic, vocabulary, fluency, …).",
  "issues": [
    {
      "original": "exact phrase from the transcript that has the issue",
      "corrected": "the cleaned-up English version",
      "explanation": "${native} one-liner: which rule/pattern this is."
    }
  ],
  "vocabUpgrades": [
    {
      "youUsed": "what they said",
      "couldSay": "a more natural / level-appropriate alternative",
      "nuance": "${native} one-liner: when this upgrade fits."
    }
  ],
  "nextFocus": "${native} one-liner: the single most important thing to work on next time."
}

Constraints:
- Up to 3 issues, up to 3 vocabUpgrades — quality over quantity
- If the transcript is essentially fine, return empty arrays — don't invent problems
- If the transcript is very short or unclear, return a kind one-liner explaining that and otherwise empty arrays`;
}
