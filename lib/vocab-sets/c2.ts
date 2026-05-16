// C2 starter pack — Mastery / Proficiency level (~16,000–20,000 words total).
// Selected from EVP (filter C2) + Cambridge CPE sample materials. At C2 the
// emphasis shifts from acquiring new vocabulary to refining stylistic choice,
// recognising connotation, and switching register.
//
// Themes: stylistic precision, BrE/AmE differentiation, literary devices,
// rhetoric, advanced idiomatic expressions, near-synonym discrimination.

import type { CuratedSet, CuratedWord } from "./a1";

const stylisticPrecision: CuratedWord[] = [
  { word: "to delineate", translation: "umreißen / klar abgrenzen", definition: "to describe or mark precisely", exampleSentence: "The contract delineates each party's responsibilities." },
  { word: "to elucidate", translation: "erläutern / klären", definition: "to make something clear; explain", exampleSentence: "Could you elucidate that point further?" },
  { word: "to extrapolate", translation: "extrapolieren / hochrechnen", definition: "to extend known data into the unknown", exampleSentence: "It is risky to extrapolate from such a small sample." },
  { word: "to obfuscate", translation: "verschleiern / verwirren", definition: "to deliberately make unclear", exampleSentence: "Jargon is often used to obfuscate weak arguments." },
  { word: "to ameliorate", translation: "verbessern / mildern", definition: "to make a bad situation better", exampleSentence: "These reforms will ameliorate working conditions." },
  { word: "to exacerbate", translation: "verschlimmern", definition: "to make a problem worse", exampleSentence: "The new tax exacerbated existing inequalities." },
  { word: "to mitigate", translation: "abmildern / abschwächen", definition: "to make less severe", exampleSentence: "We took steps to mitigate the risk." },
  { word: "to corroborate", translation: "untermauern / bestätigen", definition: "to support or confirm with evidence", exampleSentence: "Two witnesses corroborated her account." },
  { word: "to circumvent", translation: "umgehen", definition: "to find a way around something", exampleSentence: "They tried to circumvent the new regulations." },
  { word: "to discern", translation: "erkennen / ausmachen", definition: "to perceive clearly with effort", exampleSentence: "It was hard to discern his real intentions." },
];

const literaryRhetoric: CuratedWord[] = [
  { word: "alliteration", translation: "Alliteration", definition: "repetition of initial consonant sounds", exampleSentence: "'Wild and woolly' uses alliteration." },
  { word: "allegory", translation: "Allegorie", definition: "a story with a hidden symbolic meaning", exampleSentence: "Animal Farm is a political allegory." },
  { word: "irony", translation: "Ironie", definition: "saying the opposite of what is meant", exampleSentence: "There is heavy irony in his praise." },
  { word: "hyperbole", translation: "Übertreibung", definition: "deliberate exaggeration for effect", exampleSentence: "'I've told you a million times' is hyperbole." },
  { word: "juxtaposition", translation: "Gegenüberstellung", definition: "placing two things close to highlight contrast", exampleSentence: "The juxtaposition of luxury and poverty is striking." },
  { word: "rhetoric", translation: "Rhetorik", definition: "the art of effective speaking or writing", exampleSentence: "Her political rhetoric is masterful." },
  { word: "polemic", translation: "Polemik / Streitschrift", definition: "a strongly written attack on an idea", exampleSentence: "He published a polemic against the reform." },
  { word: "diatribe", translation: "Wutrede / Schimpftirade", definition: "an angry, lengthy verbal attack", exampleSentence: "She launched into a diatribe about modern education." },
  { word: "euphemism", translation: "Euphemismus / Beschönigung", definition: "a mild word used in place of a blunt one", exampleSentence: "'Passed away' is a euphemism for died." },
];

const nearSynonyms: CuratedWord[] = [
  { word: "to imply vs. infer", translation: "andeuten vs. schlussfolgern", definition: "speakers imply, listeners infer", exampleSentence: "She implied I was wrong; I inferred her disapproval." },
  { word: "anxious vs. eager", translation: "ängstlich vs. begierig", definition: "anxious = worried; eager = excited", exampleSentence: "I was eager to start, not anxious about it." },
  { word: "fewer vs. less", translation: "weniger (zählbar vs. unzählbar)", definition: "fewer for countable, less for uncountable", exampleSentence: "Fewer cars on the road means less pollution." },
  { word: "continual vs. continuous", translation: "wiederholt vs. ununterbrochen", definition: "continual = repeated with breaks; continuous = without break", exampleSentence: "There were continual interruptions during the continuous rain." },
  { word: "historic vs. historical", translation: "historisch bedeutend vs. die Geschichte betreffend", definition: "historic = important in history; historical = of the past", exampleSentence: "It was a historic moment in historical research." },
  { word: "to refute vs. to deny", translation: "widerlegen vs. abstreiten", definition: "refute = prove false; deny = say it isn't true", exampleSentence: "He refuted the claim with hard data; she merely denied it." },
];

const britishAmerican: CuratedWord[] = [
  { word: "lift / elevator", translation: "Aufzug (BrE / AmE)", definition: "machine that moves between floors — BrE: lift, AmE: elevator", exampleSentence: "Take the lift to the third floor." },
  { word: "flat / apartment", translation: "Wohnung (BrE / AmE)", definition: "a set of rooms to live in", exampleSentence: "I rent a small flat in London." },
  { word: "lorry / truck", translation: "Lkw (BrE / AmE)", definition: "a large vehicle for goods", exampleSentence: "The lorry blocked the narrow road." },
  { word: "biscuit / cookie", translation: "Keks (BrE / AmE)", definition: "a small sweet baked good", exampleSentence: "Would you like a biscuit with your tea?" },
  { word: "queue / line", translation: "Schlange (BrE / AmE)", definition: "a row of people waiting", exampleSentence: "There's a long queue at the bakery." },
  { word: "autumn / fall", translation: "Herbst (BrE / AmE)", definition: "the season after summer", exampleSentence: "The leaves change colour in autumn." },
];

const advancedIdioms: CuratedWord[] = [
  { word: "to bite the bullet", translation: "in den sauren Apfel beißen", definition: "to face a difficult situation bravely", exampleSentence: "I had to bite the bullet and tell him the truth." },
  { word: "the lion's share", translation: "der Löwenanteil", definition: "the largest part", exampleSentence: "She did the lion's share of the work." },
  { word: "to put the cart before the horse", translation: "das Pferd von hinten aufzäumen", definition: "to do things in the wrong order", exampleSentence: "Marketing before product is putting the cart before the horse." },
  { word: "a watershed moment", translation: "ein Wendepunkt", definition: "a turning point in history", exampleSentence: "1989 was a watershed moment for Europe." },
  { word: "to gild the lily", translation: "etwas Übertreibung hinzufügen", definition: "to spoil something good by trying to improve it", exampleSentence: "Adding more graphics would gild the lily." },
  { word: "Pyrrhic victory", translation: "Pyrrhussieg", definition: "a win that costs more than it's worth", exampleSentence: "Winning the lawsuit was a Pyrrhic victory." },
];

const academicNuance: CuratedWord[] = [
  { word: "epistemology", translation: "Erkenntnistheorie", definition: "the philosophical study of knowledge", exampleSentence: "Epistemology asks how we know what we know." },
  { word: "paradigm shift", translation: "Paradigmenwechsel", definition: "a fundamental change in approach", exampleSentence: "Quantum mechanics caused a paradigm shift." },
  { word: "dichotomy", translation: "Dichotomie / Gegensatzpaar", definition: "a division between two contrasting things", exampleSentence: "The mind/body dichotomy is contested." },
  { word: "ostensible", translation: "vorgeblich / scheinbar", definition: "apparent but possibly not real", exampleSentence: "The ostensible reason was budget; the real one was politics." },
  { word: "tantamount to", translation: "gleichbedeutend mit", definition: "equivalent in seriousness to", exampleSentence: "His silence was tantamount to agreement." },
  { word: "vis-à-vis", translation: "in Bezug auf / gegenüber", definition: "in relation to; compared with", exampleSentence: "Our position vis-à-vis the new regulation is unchanged." },
];

const registerSwitching: CuratedWord[] = [
  { word: "albeit", translation: "wenngleich", definition: "although (formal)", exampleSentence: "It was a useful, albeit costly, exercise." },
  { word: "henceforth", translation: "fortan / künftig", definition: "from this time on (formal)", exampleSentence: "Henceforth, all reports will be electronic." },
  { word: "notwithstanding", translation: "ungeachtet / trotz", definition: "despite (formal)", exampleSentence: "Notwithstanding the criticism, the policy continued." },
  { word: "qua", translation: "als / in der Eigenschaft als", definition: "in the role of (very formal)", exampleSentence: "She spoke qua representative of the union." },
  { word: "ergo", translation: "also / folglich", definition: "therefore (formal/Latin)", exampleSentence: "He's the only one with the key, ergo he must have done it." },
  { word: "modus operandi", translation: "Vorgehensweise", definition: "a typical way of operating", exampleSentence: "Surprise visits are her modus operandi." },
];

export const C2_SET: CuratedSet = {
  id: "c2-mastery",
  cefrLevel: "C2",
  title: { de: "C2 Mastery-Wortschatz", en: "C2 mastery vocabulary" },
  description: {
    de: "Über 50 Wörter für die Meisterstufe — präzise Verben, literarische Stilmittel, Nahsynonym-Differenzierung, BrE vs. AmE, fortgeschrittene Idiome, akademische Nuancen, formales Register (EVP C2 + Cambridge CPE).",
    en: "50+ words at mastery level — precise verbs, literary devices, near-synonym distinctions, BrE vs. AmE, advanced idioms, academic nuance, formal register (EVP C2 + Cambridge CPE).",
  },
  words: [
    ...stylisticPrecision,
    ...literaryRhetoric,
    ...nearSynonyms,
    ...britishAmerican,
    ...advancedIdioms,
    ...academicNuance,
    ...registerSwitching,
  ],
};
