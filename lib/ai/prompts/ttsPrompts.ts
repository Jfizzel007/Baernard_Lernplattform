/**
 * Speaking instruction for the British-accent voice. Sent through the
 * `instructions` parameter of an instruction-capable TTS model — never
 * prepended to the input text, because tts-1 reads its input verbatim and
 * would speak the instruction aloud.
 */
export const UK_ACCENT_INSTRUCTIONS =
  "Speak with a clear British English (Received Pronunciation) accent.";
