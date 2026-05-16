// Collocations — fixed word combinations that native speakers use as
// "set phrases", where one preposition / verb / adjective is correct and
// any synonym sounds wrong even when grammatical.
//
// German learners hit these constantly:
//   "make a decision" (NOT "do a decision")
//   "do homework"     (NOT "make homework")
//   "depend on"       (NOT "depend from", which mirrors "abhängen von")
//
// Each entry pairs the canonical English collocation with:
//   - the typical German learner mistake (the "almost-right" alternative)
//   - a category for filtering (verb+noun, adj+noun, prep, etc.)
//   - a CEFR tag so beginners only see the basics first
//   - a short German explanation so the user understands WHY this combo
//
// Data is curated by hand — this is the kind of thing that doesn't fit
// frequency lists; a small high-impact set beats a noisy automatic dump.

import type { CefrLevel } from "@/lib/cefr";

export type CollocationCategory =
  | "verb-noun"      // make a decision, take a shower
  | "adj-noun"       // heavy rain, strong coffee
  | "verb-prep"      // depend on, listen to
  | "noun-prep"      // interest in, reason for
  | "adj-prep";      // good at, afraid of

export interface Collocation {
  /** The correct English form, e.g. "make a decision". */
  correct: string;
  /** The typical German-learner pitfall, e.g. "do a decision". */
  pitfall: string;
  /** Short German gloss / explanation. */
  germanExplanation: string;
  /** Natural example sentence using the collocation. */
  example: string;
  category: CollocationCategory;
  cefrLevel: CefrLevel;
}

export const COLLOCATIONS: Collocation[] = [
  // ── Verb + noun (the classic make/do/take/have group) ────────────────
  { correct: "make a decision", pitfall: "do a decision", germanExplanation: "eine Entscheidung treffen — immer 'make', nicht 'do'.", example: "We need to make a decision by Friday.", category: "verb-noun", cefrLevel: "A2" },
  { correct: "do homework", pitfall: "make homework", germanExplanation: "Hausaufgaben machen — bei Pflichtaufgaben immer 'do'.", example: "I have to do my homework after dinner.", category: "verb-noun", cefrLevel: "A1" },
  { correct: "take a shower", pitfall: "make a shower", germanExplanation: "duschen — die Aktivität 'take', nicht 'make'.", example: "She takes a shower every morning.", category: "verb-noun", cefrLevel: "A1" },
  { correct: "take a photo", pitfall: "make a photo", germanExplanation: "ein Foto machen — auf Englisch 'take', nicht 'make'.", example: "Can you take a photo of us?", category: "verb-noun", cefrLevel: "A1" },
  { correct: "have breakfast", pitfall: "make breakfast", germanExplanation: "frühstücken — 'have' für die Mahlzeit selbst, 'make' nur fürs Zubereiten.", example: "I usually have breakfast at 7.", category: "verb-noun", cefrLevel: "A1" },
  { correct: "make a mistake", pitfall: "do a mistake", germanExplanation: "einen Fehler machen — immer 'make a mistake'.", example: "Everyone makes mistakes sometimes.", category: "verb-noun", cefrLevel: "A2" },
  { correct: "do a favour", pitfall: "make a favour", germanExplanation: "einen Gefallen tun — bei Gefälligkeiten 'do', nicht 'make'.", example: "Could you do me a favour?", category: "verb-noun", cefrLevel: "B1" },
  { correct: "make progress", pitfall: "do progress", germanExplanation: "Fortschritte machen — 'make progress', niemals 'do progress'.", example: "She's making real progress in English.", category: "verb-noun", cefrLevel: "B1" },
  { correct: "do business", pitfall: "make business", germanExplanation: "Geschäfte machen — 'do business with someone'.", example: "We do business with several German firms.", category: "verb-noun", cefrLevel: "B1" },
  { correct: "have a shower", pitfall: "do a shower", germanExplanation: "(BrE) duschen — auch 'have' funktioniert, vor allem in UK.", example: "I'll have a shower and then we can go.", category: "verb-noun", cefrLevel: "A2" },
  { correct: "make money", pitfall: "earn money", germanExplanation: "Geld verdienen — beides geht, aber 'make money' ist alltäglicher.", example: "How does this company make money?", category: "verb-noun", cefrLevel: "A2" },
  { correct: "take a break", pitfall: "make a break", germanExplanation: "Pause machen — 'take', nicht 'make'.", example: "Let's take a break for ten minutes.", category: "verb-noun", cefrLevel: "A2" },
  { correct: "take a chance", pitfall: "make a chance", germanExplanation: "ein Risiko eingehen — 'take', nie 'make'.", example: "Just take a chance and apply for the job.", category: "verb-noun", cefrLevel: "B1" },
  { correct: "have a good time", pitfall: "make a good time", germanExplanation: "Spaß haben — 'have', nicht 'make'.", example: "We had a great time at the party.", category: "verb-noun", cefrLevel: "A2" },
  { correct: "give somebody a call", pitfall: "make somebody a call", germanExplanation: "jemanden anrufen — 'give a call' oder einfach 'call'.", example: "Give me a call when you arrive.", category: "verb-noun", cefrLevel: "B1" },

  // ── Adjective + noun (intensifiers) ─────────────────────────────────
  { correct: "heavy rain", pitfall: "strong rain", germanExplanation: "starker Regen — englisch 'heavy', nicht 'strong'.", example: "We expect heavy rain tomorrow.", category: "adj-noun", cefrLevel: "B1" },
  { correct: "strong coffee", pitfall: "heavy coffee", germanExplanation: "starker Kaffee — beim Geschmack 'strong', nicht 'heavy'.", example: "I need a strong coffee in the morning.", category: "adj-noun", cefrLevel: "A2" },
  { correct: "fast food", pitfall: "quick food", germanExplanation: "Schnellrestaurant-Essen — fester Begriff 'fast food'.", example: "I try not to eat too much fast food.", category: "adj-noun", cefrLevel: "A2" },
  { correct: "high price", pitfall: "expensive price", germanExplanation: "hoher Preis — 'high', nicht 'expensive' (das beschreibt das Produkt).", example: "The high price put us off.", category: "adj-noun", cefrLevel: "B1" },
  { correct: "deep sleep", pitfall: "heavy sleep", germanExplanation: "tiefer Schlaf — 'deep', nicht 'heavy'.", example: "He fell into a deep sleep.", category: "adj-noun", cefrLevel: "B1" },
  { correct: "bad weather", pitfall: "ugly weather", germanExplanation: "schlechtes Wetter — 'bad', nicht 'ugly'.", example: "The flight was delayed due to bad weather.", category: "adj-noun", cefrLevel: "A1" },
  { correct: "loud noise", pitfall: "strong noise", germanExplanation: "lauter Lärm — 'loud', nicht 'strong'.", example: "There's a loud noise coming from upstairs.", category: "adj-noun", cefrLevel: "A2" },
  { correct: "warm welcome", pitfall: "hot welcome", germanExplanation: "herzlicher Empfang — 'warm', nicht 'hot'.", example: "Thank you for the warm welcome.", category: "adj-noun", cefrLevel: "B1" },

  // ── Verb + preposition (false-friend prepositions) ───────────────────
  { correct: "depend on", pitfall: "depend from", germanExplanation: "abhängen von — englisch 'on', nicht 'from' wie im Deutschen.", example: "It depends on the weather.", category: "verb-prep", cefrLevel: "B1" },
  { correct: "listen to", pitfall: "listen ø", germanExplanation: "zuhören — immer mit 'to', auch wenn deutsch ohne Präposition.", example: "I listen to music every day.", category: "verb-prep", cefrLevel: "A1" },
  { correct: "wait for", pitfall: "wait on", germanExplanation: "warten auf — 'wait for', nicht 'wait on' (heißt 'bedienen').", example: "I'm waiting for the bus.", category: "verb-prep", cefrLevel: "A1" },
  { correct: "look at", pitfall: "look on", germanExplanation: "anschauen — 'look at', 'look on' bedeutet 'zusehen, ohne einzugreifen'.", example: "Look at this photo!", category: "verb-prep", cefrLevel: "A1" },
  { correct: "look for", pitfall: "search after", germanExplanation: "suchen nach — 'look for' (oder 'search for'), nicht 'search after'.", example: "I'm looking for my keys.", category: "verb-prep", cefrLevel: "A2" },
  { correct: "agree with", pitfall: "agree to", germanExplanation: "zustimmen mit — bei Personen 'with', bei Plänen 'to'.", example: "I agree with you on that point.", category: "verb-prep", cefrLevel: "B1" },
  { correct: "think about", pitfall: "think on", germanExplanation: "nachdenken über — 'think about' (Idee) oder 'think of' (Erinnerung).", example: "I'll think about your offer.", category: "verb-prep", cefrLevel: "A2" },
  { correct: "talk to", pitfall: "talk with", germanExplanation: "mit jemandem sprechen — beides geht, 'talk to' ist häufiger.", example: "Can I talk to you for a minute?", category: "verb-prep", cefrLevel: "A1" },
  { correct: "apologise for", pitfall: "apologise about", germanExplanation: "sich entschuldigen für — 'for', nicht 'about'.", example: "She apologised for being late.", category: "verb-prep", cefrLevel: "B1" },
  { correct: "consist of", pitfall: "consist from", germanExplanation: "bestehen aus — 'of', nicht 'from'.", example: "The team consists of five people.", category: "verb-prep", cefrLevel: "B2" },
  { correct: "rely on", pitfall: "rely to", germanExplanation: "sich verlassen auf — 'on', nicht 'to'.", example: "You can rely on me.", category: "verb-prep", cefrLevel: "B1" },
  { correct: "succeed in", pitfall: "succeed at", germanExplanation: "Erfolg haben bei — 'in', nicht 'at' (für Aktivitäten).", example: "She succeeded in passing the exam.", category: "verb-prep", cefrLevel: "B2" },

  // ── Noun + preposition ──────────────────────────────────────────────
  { correct: "interest in", pitfall: "interest for", germanExplanation: "Interesse an — 'in', nicht 'for'.", example: "She has a strong interest in history.", category: "noun-prep", cefrLevel: "B1" },
  { correct: "reason for", pitfall: "reason of", germanExplanation: "Grund für — 'for', nicht 'of'.", example: "What's the reason for the delay?", category: "noun-prep", cefrLevel: "B1" },
  { correct: "solution to", pitfall: "solution for", germanExplanation: "Lösung für — 'to a problem', nicht 'for'.", example: "There's no easy solution to this problem.", category: "noun-prep", cefrLevel: "B1" },
  { correct: "answer to", pitfall: "answer of", germanExplanation: "Antwort auf — 'to', nicht 'of'.", example: "I don't know the answer to your question.", category: "noun-prep", cefrLevel: "A2" },
  { correct: "demand for", pitfall: "demand of", germanExplanation: "Nachfrage nach — 'for'.", example: "There's a high demand for skilled workers.", category: "noun-prep", cefrLevel: "B2" },

  // ── Adjective + preposition ─────────────────────────────────────────
  { correct: "good at", pitfall: "good in", germanExplanation: "gut in — 'at', nicht 'in' wie im Deutschen.", example: "She's really good at chess.", category: "adj-prep", cefrLevel: "A2" },
  { correct: "bad at", pitfall: "bad in", germanExplanation: "schlecht in — 'at', nicht 'in'.", example: "I'm bad at maths.", category: "adj-prep", cefrLevel: "A2" },
  { correct: "afraid of", pitfall: "afraid from", germanExplanation: "Angst vor — 'of', nicht 'from'.", example: "He's afraid of dogs.", category: "adj-prep", cefrLevel: "A2" },
  { correct: "interested in", pitfall: "interested for", germanExplanation: "interessiert an — 'in', nicht 'for'.", example: "I'm interested in learning Spanish.", category: "adj-prep", cefrLevel: "A2" },
  { correct: "proud of", pitfall: "proud on", germanExplanation: "stolz auf — 'of', nicht 'on'.", example: "We're so proud of you!", category: "adj-prep", cefrLevel: "A2" },
  { correct: "famous for", pitfall: "famous of", germanExplanation: "berühmt für — 'for', nicht 'of'.", example: "Italy is famous for its food.", category: "adj-prep", cefrLevel: "B1" },
  { correct: "different from", pitfall: "different than", germanExplanation: "anders als — 'from' (BrE & Standard), 'than' eher AmE.", example: "This phone is different from the old one.", category: "adj-prep", cefrLevel: "B1" },
  { correct: "married to", pitfall: "married with", germanExplanation: "verheiratet mit — 'to', nicht 'with'.", example: "She's married to a doctor.", category: "adj-prep", cefrLevel: "B1" },
  { correct: "responsible for", pitfall: "responsible of", germanExplanation: "verantwortlich für — 'for'.", example: "Who's responsible for this mess?", category: "adj-prep", cefrLevel: "B1" },
  { correct: "similar to", pitfall: "similar with", germanExplanation: "ähnlich wie — 'to', nicht 'with'.", example: "This recipe is similar to the one we tried last week.", category: "adj-prep", cefrLevel: "B1" },
];

export const COLLOCATION_CATEGORY_LABELS_DE: Record<CollocationCategory, string> = {
  "verb-noun": "Verb + Nomen",
  "adj-noun": "Adjektiv + Nomen",
  "verb-prep": "Verb + Präposition",
  "noun-prep": "Nomen + Präposition",
  "adj-prep": "Adjektiv + Präposition",
};

export const COLLOCATION_CATEGORY_LABELS_EN: Record<CollocationCategory, string> = {
  "verb-noun": "Verb + noun",
  "adj-noun": "Adjective + noun",
  "verb-prep": "Verb + preposition",
  "noun-prep": "Noun + preposition",
  "adj-prep": "Adjective + preposition",
};

/** Filter collocations to only those at or below the user's CEFR level. */
export function collocationsForLevel(level: CefrLevel): Collocation[] {
  const order: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const max = order.indexOf(level);
  return COLLOCATIONS.filter((c) => order.indexOf(c.cefrLevel) <= max);
}
