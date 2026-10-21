// The 80 most useful irregular English verbs for German learners.
// Each entry: infinitive, past simple (V2), past participle (V3), German.
// Tagged by CEFR level so beginners only see what they actually need.
//
// Source: intersection of Cambridge English Profile irregular-verbs list and
// the 100 most frequent English verbs.

import type { CefrLevel } from "@/lib/cefr";

export interface IrregularVerb {
  infinitive: string;     // V1 (e.g. "go")
  pastSimple: string;     // V2 (e.g. "went")
  pastParticiple: string; // V3 (e.g. "gone")
  germanTranslation: string;
  cefrLevel: CefrLevel;
  /** Optional contrast / note (e.g. "lay vs lie"). */
  note?: string;
}

// ─────────────────────────────────────────────────────────────────────────
// Word-family derivations
// ─────────────────────────────────────────────────────────────────────────

/**
 * Standard English consonants used by the CVC doubling rule for -ing.
 * Excludes 'w', 'x', 'y' which never double.
 */
const VOWELS = "aeiouAEIOU";
const NEVER_DOUBLE = new Set(["w", "x", "y"]);

/**
 * Forms the rules below can't derive: "be" is too short for the -e rule
 * ("bing"), and stress-final two-syllable verbs double their consonant even
 * though they fall outside the one-syllable CVC heuristic.
 */
const ING_EXCEPTIONS: Record<string, string> = {
  be: "being",
  forget: "forgetting",
  forbid: "forbidding",
  upset: "upsetting",
};

/**
 * Build the present-participle (V-ing) form from the infinitive,
 * applying the standard English spelling rules:
 *   - ends in -ie  → swap to -y + ing  (lie → lying, die → dying)
 *   - ends in -e   → drop e + ing      (write → writing, drive → driving)
 *   - ends in CVC short vowel and the consonant is doubleable
 *                  → double + ing      (run → running, sit → sitting)
 *   - otherwise    → + ing             (eat → eating, see → seeing)
 *
 * Rule has a few well-known exceptions (e.g. visit → visiting, not
 * visitting). For an MVP-grade auto-derivation that covers ~95% of
 * the irregular-verb list it's good enough.
 */
export function presentParticiple(infinitive: string): string {
  const v = infinitive.toLowerCase();
  if (v.length === 0) return v;
  if (ING_EXCEPTIONS[v]) return ING_EXCEPTIONS[v];

  if (v.endsWith("ie")) {
    return v.slice(0, -2) + "ying";
  }
  if (v.endsWith("e") && !v.endsWith("ee") && !v.endsWith("oe")) {
    return v.slice(0, -1) + "ing";
  }
  // CVC: only single-syllable verbs roughly — we approximate by checking
  // that the verb is 3-5 letters and ends in consonant+vowel+consonant.
  if (v.length >= 3 && v.length <= 5) {
    const last = v[v.length - 1];
    const mid = v[v.length - 2];
    const before = v[v.length - 3];
    if (
      !VOWELS.includes(last) &&
      VOWELS.includes(mid) &&
      !VOWELS.includes(before) &&
      !NEVER_DOUBLE.has(last)
    ) {
      return v + last + "ing";
    }
  }
  return v + "ing";
}

/**
 * Returns the 4 forms of an irregular verb that share a word family:
 *   V1 (infinitive), V2 (past simple), V3 (past participle), V-ing.
 */
export function verbFamily(verb: IrregularVerb): {
  infinitive: string;
  pastSimple: string;
  pastParticiple: string;
  presentParticiple: string;
} {
  // Use the FIRST form when the infinitive contains a slash (unusual but
  // safe). For pastSimple/Participle we keep the slash variants as-is.
  const inf = verb.infinitive.split("/")[0];
  return {
    infinitive: verb.infinitive,
    pastSimple: verb.pastSimple,
    pastParticiple: verb.pastParticiple,
    presentParticiple: presentParticiple(inf),
  };
}

export const IRREGULAR_VERBS: IrregularVerb[] = [
  // === A1: the absolute essentials ===
  { infinitive: "be", pastSimple: "was/were", pastParticiple: "been", germanTranslation: "sein", cefrLevel: "A1" },
  { infinitive: "have", pastSimple: "had", pastParticiple: "had", germanTranslation: "haben", cefrLevel: "A1" },
  { infinitive: "do", pastSimple: "did", pastParticiple: "done", germanTranslation: "tun / machen", cefrLevel: "A1" },
  { infinitive: "go", pastSimple: "went", pastParticiple: "gone", germanTranslation: "gehen", cefrLevel: "A1" },
  { infinitive: "come", pastSimple: "came", pastParticiple: "come", germanTranslation: "kommen", cefrLevel: "A1" },
  { infinitive: "see", pastSimple: "saw", pastParticiple: "seen", germanTranslation: "sehen", cefrLevel: "A1" },
  { infinitive: "say", pastSimple: "said", pastParticiple: "said", germanTranslation: "sagen", cefrLevel: "A1" },
  { infinitive: "get", pastSimple: "got", pastParticiple: "got/gotten", germanTranslation: "bekommen", cefrLevel: "A1" },
  { infinitive: "make", pastSimple: "made", pastParticiple: "made", germanTranslation: "machen", cefrLevel: "A1" },
  { infinitive: "know", pastSimple: "knew", pastParticiple: "known", germanTranslation: "wissen / kennen", cefrLevel: "A1" },
  { infinitive: "take", pastSimple: "took", pastParticiple: "taken", germanTranslation: "nehmen", cefrLevel: "A1" },
  { infinitive: "give", pastSimple: "gave", pastParticiple: "given", germanTranslation: "geben", cefrLevel: "A1" },
  { infinitive: "eat", pastSimple: "ate", pastParticiple: "eaten", germanTranslation: "essen", cefrLevel: "A1" },
  { infinitive: "drink", pastSimple: "drank", pastParticiple: "drunk", germanTranslation: "trinken", cefrLevel: "A1" },
  { infinitive: "read", pastSimple: "read", pastParticiple: "read", germanTranslation: "lesen", cefrLevel: "A1", note: "geschrieben gleich, gesprochen wie 'red'" },
  { infinitive: "write", pastSimple: "wrote", pastParticiple: "written", germanTranslation: "schreiben", cefrLevel: "A1" },
  { infinitive: "speak", pastSimple: "spoke", pastParticiple: "spoken", germanTranslation: "sprechen", cefrLevel: "A1" },
  { infinitive: "sleep", pastSimple: "slept", pastParticiple: "slept", germanTranslation: "schlafen", cefrLevel: "A1" },
  { infinitive: "run", pastSimple: "ran", pastParticiple: "run", germanTranslation: "rennen / laufen", cefrLevel: "A1" },
  { infinitive: "sit", pastSimple: "sat", pastParticiple: "sat", germanTranslation: "sitzen", cefrLevel: "A1" },
  { infinitive: "stand", pastSimple: "stood", pastParticiple: "stood", germanTranslation: "stehen", cefrLevel: "A1" },
  { infinitive: "buy", pastSimple: "bought", pastParticiple: "bought", germanTranslation: "kaufen", cefrLevel: "A1" },
  { infinitive: "find", pastSimple: "found", pastParticiple: "found", germanTranslation: "finden", cefrLevel: "A1" },
  { infinitive: "think", pastSimple: "thought", pastParticiple: "thought", germanTranslation: "denken", cefrLevel: "A1" },
  { infinitive: "feel", pastSimple: "felt", pastParticiple: "felt", germanTranslation: "fühlen", cefrLevel: "A1" },

  // === A2: high-frequency intermediate ===
  { infinitive: "leave", pastSimple: "left", pastParticiple: "left", germanTranslation: "verlassen / gehen", cefrLevel: "A2" },
  { infinitive: "tell", pastSimple: "told", pastParticiple: "told", germanTranslation: "erzählen / sagen", cefrLevel: "A2" },
  { infinitive: "send", pastSimple: "sent", pastParticiple: "sent", germanTranslation: "senden", cefrLevel: "A2" },
  { infinitive: "meet", pastSimple: "met", pastParticiple: "met", germanTranslation: "treffen", cefrLevel: "A2" },
  { infinitive: "bring", pastSimple: "brought", pastParticiple: "brought", germanTranslation: "bringen", cefrLevel: "A2" },
  { infinitive: "begin", pastSimple: "began", pastParticiple: "begun", germanTranslation: "beginnen", cefrLevel: "A2" },
  { infinitive: "break", pastSimple: "broke", pastParticiple: "broken", germanTranslation: "brechen / zerbrechen", cefrLevel: "A2" },
  { infinitive: "drive", pastSimple: "drove", pastParticiple: "driven", germanTranslation: "fahren", cefrLevel: "A2" },
  { infinitive: "fly", pastSimple: "flew", pastParticiple: "flown", germanTranslation: "fliegen", cefrLevel: "A2" },
  { infinitive: "swim", pastSimple: "swam", pastParticiple: "swum", germanTranslation: "schwimmen", cefrLevel: "A2" },
  { infinitive: "ride", pastSimple: "rode", pastParticiple: "ridden", germanTranslation: "reiten / fahren (Rad)", cefrLevel: "A2" },
  { infinitive: "wear", pastSimple: "wore", pastParticiple: "worn", germanTranslation: "tragen (Kleidung)", cefrLevel: "A2" },
  { infinitive: "lose", pastSimple: "lost", pastParticiple: "lost", germanTranslation: "verlieren", cefrLevel: "A2" },
  { infinitive: "win", pastSimple: "won", pastParticiple: "won", germanTranslation: "gewinnen", cefrLevel: "A2" },
  { infinitive: "pay", pastSimple: "paid", pastParticiple: "paid", germanTranslation: "bezahlen", cefrLevel: "A2" },
  { infinitive: "keep", pastSimple: "kept", pastParticiple: "kept", germanTranslation: "behalten", cefrLevel: "A2" },
  { infinitive: "let", pastSimple: "let", pastParticiple: "let", germanTranslation: "lassen", cefrLevel: "A2" },
  { infinitive: "cut", pastSimple: "cut", pastParticiple: "cut", germanTranslation: "schneiden", cefrLevel: "A2" },
  { infinitive: "put", pastSimple: "put", pastParticiple: "put", germanTranslation: "stellen / setzen / legen", cefrLevel: "A2" },
  { infinitive: "shut", pastSimple: "shut", pastParticiple: "shut", germanTranslation: "schließen", cefrLevel: "A2" },
  { infinitive: "wake", pastSimple: "woke", pastParticiple: "woken", germanTranslation: "aufwachen", cefrLevel: "A2" },
  { infinitive: "spend", pastSimple: "spent", pastParticiple: "spent", germanTranslation: "ausgeben / verbringen", cefrLevel: "A2" },
  { infinitive: "lend", pastSimple: "lent", pastParticiple: "lent", germanTranslation: "verleihen", cefrLevel: "A2" },
  { infinitive: "lead", pastSimple: "led", pastParticiple: "led", germanTranslation: "führen", cefrLevel: "A2" },
  { infinitive: "hold", pastSimple: "held", pastParticiple: "held", germanTranslation: "halten", cefrLevel: "A2" },
  { infinitive: "fall", pastSimple: "fell", pastParticiple: "fallen", germanTranslation: "fallen", cefrLevel: "A2" },
  { infinitive: "rise", pastSimple: "rose", pastParticiple: "risen", germanTranslation: "aufsteigen / aufgehen", cefrLevel: "A2" },
  { infinitive: "choose", pastSimple: "chose", pastParticiple: "chosen", germanTranslation: "wählen", cefrLevel: "A2" },
  { infinitive: "build", pastSimple: "built", pastParticiple: "built", germanTranslation: "bauen", cefrLevel: "A2" },
  { infinitive: "catch", pastSimple: "caught", pastParticiple: "caught", germanTranslation: "fangen", cefrLevel: "A2" },
  { infinitive: "teach", pastSimple: "taught", pastParticiple: "taught", germanTranslation: "lehren / unterrichten", cefrLevel: "A2" },

  // === B1: less common but valuable ===
  { infinitive: "understand", pastSimple: "understood", pastParticiple: "understood", germanTranslation: "verstehen", cefrLevel: "B1" },
  { infinitive: "forget", pastSimple: "forgot", pastParticiple: "forgotten", germanTranslation: "vergessen", cefrLevel: "B1" },
  { infinitive: "hear", pastSimple: "heard", pastParticiple: "heard", germanTranslation: "hören", cefrLevel: "B1" },
  { infinitive: "fight", pastSimple: "fought", pastParticiple: "fought", germanTranslation: "kämpfen", cefrLevel: "B1" },
  { infinitive: "throw", pastSimple: "threw", pastParticiple: "thrown", germanTranslation: "werfen", cefrLevel: "B1" },
  { infinitive: "grow", pastSimple: "grew", pastParticiple: "grown", germanTranslation: "wachsen", cefrLevel: "B1" },
  { infinitive: "draw", pastSimple: "drew", pastParticiple: "drawn", germanTranslation: "zeichnen", cefrLevel: "B1" },
  { infinitive: "blow", pastSimple: "blew", pastParticiple: "blown", germanTranslation: "blasen / wehen", cefrLevel: "B1" },
  { infinitive: "freeze", pastSimple: "froze", pastParticiple: "frozen", germanTranslation: "frieren / einfrieren", cefrLevel: "B1" },
  { infinitive: "shake", pastSimple: "shook", pastParticiple: "shaken", germanTranslation: "schütteln", cefrLevel: "B1" },
  { infinitive: "bite", pastSimple: "bit", pastParticiple: "bitten", germanTranslation: "beißen", cefrLevel: "B1" },
  { infinitive: "hide", pastSimple: "hid", pastParticiple: "hidden", germanTranslation: "verstecken", cefrLevel: "B1" },
  { infinitive: "shine", pastSimple: "shone", pastParticiple: "shone", germanTranslation: "scheinen", cefrLevel: "B1" },
  { infinitive: "ring", pastSimple: "rang", pastParticiple: "rung", germanTranslation: "klingeln / läuten", cefrLevel: "B1" },
  { infinitive: "sing", pastSimple: "sang", pastParticiple: "sung", germanTranslation: "singen", cefrLevel: "B1" },
  { infinitive: "sink", pastSimple: "sank", pastParticiple: "sunk", germanTranslation: "sinken", cefrLevel: "B1" },
  { infinitive: "spring", pastSimple: "sprang", pastParticiple: "sprung", germanTranslation: "springen", cefrLevel: "B1" },
  { infinitive: "lay", pastSimple: "laid", pastParticiple: "laid", germanTranslation: "legen", cefrLevel: "B1", note: "lay = legen (etwas hinlegen). Lie = liegen — nicht verwechseln!" },
  { infinitive: "lie", pastSimple: "lay", pastParticiple: "lain", germanTranslation: "liegen", cefrLevel: "B1", note: "Verwechslungsgefahr: lie/lay/lain = liegen, NICHT lügen!" },
  { infinitive: "hit", pastSimple: "hit", pastParticiple: "hit", germanTranslation: "schlagen / treffen", cefrLevel: "B1" },
  { infinitive: "hurt", pastSimple: "hurt", pastParticiple: "hurt", germanTranslation: "verletzen / wehtun", cefrLevel: "B1" },
  { infinitive: "cost", pastSimple: "cost", pastParticiple: "cost", germanTranslation: "kosten", cefrLevel: "B1" },
  { infinitive: "spread", pastSimple: "spread", pastParticiple: "spread", germanTranslation: "verbreiten / ausbreiten", cefrLevel: "B1" },
  { infinitive: "burn", pastSimple: "burnt/burned", pastParticiple: "burnt/burned", germanTranslation: "brennen / verbrennen", cefrLevel: "B1" },
  { infinitive: "deal", pastSimple: "dealt", pastParticiple: "dealt", germanTranslation: "umgehen / handeln", cefrLevel: "B1" },
  { infinitive: "mean", pastSimple: "meant", pastParticiple: "meant", germanTranslation: "bedeuten / meinen", cefrLevel: "B1" },
];

export function irregularVerbsForLevel(level: CefrLevel): IrregularVerb[] {
  // include this level + everything below, since lower-level verbs stay essential
  const order: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const max = order.indexOf(level);
  return IRREGULAR_VERBS.filter((v) => order.indexOf(v.cefrLevel) <= max);
}
