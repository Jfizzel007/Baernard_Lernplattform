// Hand-curated grammar reference, structured to slot directly into UI cards.
// Each topic has a short German explanation, the rule(s), positive/negative
// examples and an optional mnemonic. CEFR-tagged so we can filter by level.
//
// Sourced from English Grammar Profile (EGP), Cambridge grammar references,
// and Michael Swan's *Practical English Usage*.

import type { CefrLevel } from "@/lib/cefr";

export interface GrammarExample {
  ok: string;
  notOk?: string;
  note?: string;
}

export interface GrammarTopic {
  id: string;
  cefrLevel: CefrLevel;
  /** Short title shown on the card. */
  title: { de: string; en: string };
  /** Category for grouping in the UI. */
  category:
    | "articles"
    | "pronouns"
    | "verbs"
    | "tenses"
    | "questions"
    | "prepositions"
    | "modals"
    | "conditionals"
    | "passive"
    | "discourse";
  /** 1–2 sentence explanation in the user's native language. */
  explanation: { de: string; en: string };
  /** Bullet rules (kept brief). */
  rules: { de: string[]; en: string[] };
  /** 2–4 short examples, with optional contrast pairs. */
  examples: GrammarExample[];
  /** Optional one-line memory hook (in native language). */
  mnemonic?: { de: string; en: string };
}

const A1: GrammarTopic[] = [
  {
    id: "a-vs-an",
    cefrLevel: "A1",
    category: "articles",
    title: { de: "a oder an?", en: "a or an?" },
    explanation: {
      de: "Wir benutzen 'a' vor Konsonant-Lauten und 'an' vor Vokal-Lauten — entscheidend ist der LAUT, nicht der Buchstabe.",
      en: "We use 'a' before consonant sounds and 'an' before vowel sounds — what matters is the SOUND, not the letter.",
    },
    rules: {
      de: [
        "Konsonant-Laut → 'a': a book, a cat, a uniform (klingt wie 'yu-niform')",
        "Vokal-Laut → 'an': an apple, an hour (h ist stumm), an MP3 (klingt wie 'em')",
      ],
      en: [
        "Consonant sound → 'a': a book, a cat, a uniform (sounds like 'yu-niform')",
        "Vowel sound → 'an': an apple, an hour (silent h), an MP3 (sounds like 'em')",
      ],
    },
    examples: [
      { ok: "I have a dog.", notOk: "I have an dog." },
      { ok: "She is an artist.", notOk: "She is a artist." },
      { ok: "He waited an hour.", note: "'h' ist stumm" },
      { ok: "It's a university.", note: "'u' klingt wie 'yu' — also Konsonant" },
    ],
    mnemonic: {
      de: "Sprich's laut: hörst du einen Vokal vorne? → an. Sonst → a.",
      en: "Say it aloud: vowel sound at the start? → an. Otherwise → a.",
    },
  },
  {
    id: "is-am-are",
    cefrLevel: "A1",
    category: "verbs",
    title: { de: "is, am, are (to be)", en: "is, am, are (to be)" },
    explanation: {
      de: "Das Verb 'to be' (sein) hat drei Formen im Präsens, je nach Subjekt.",
      en: "The verb 'to be' has three present-tense forms, depending on the subject.",
    },
    rules: {
      de: [
        "I → am",
        "he / she / it / Anna → is",
        "you / we / they / the kids → are",
      ],
      en: ["I → am", "he / she / it / Anna → is", "you / we / they / the kids → are"],
    },
    examples: [
      { ok: "I am tired." },
      { ok: "She is happy.", notOk: "She are happy." },
      { ok: "We are at home.", notOk: "We is at home." },
    ],
  },
  {
    id: "have-vs-has",
    cefrLevel: "A1",
    category: "verbs",
    title: { de: "have oder has?", en: "have or has?" },
    explanation: {
      de: "Im Präsens benutzen wir 'has' nur bei der 3. Person Singular (he/she/it). Bei allen anderen 'have'.",
      en: "In the present, 'has' is only for 3rd person singular (he/she/it). All others use 'have'.",
    },
    rules: {
      de: [
        "I / you / we / they → have",
        "he / she / it / der Hund / Anna → has",
      ],
      en: ["I / you / we / they → have", "he / she / it / the dog / Anna → has"],
    },
    examples: [
      { ok: "I have two sisters.", notOk: "I has two sisters." },
      { ok: "She has a new car.", notOk: "She have a new car." },
      { ok: "They have time today." },
      { ok: "The dog has a ball.", note: "'der Hund' = 'it' = has" },
    ],
    mnemonic: {
      de: "Eselsbrücke: Bei he/she/it muss ein 's' dran. Auch bei 'do' → 'does'.",
      en: "Memory hook: he/she/it adds an 's'. Also 'do' → 'does'.",
    },
  },
  {
    id: "third-person-s",
    cefrLevel: "A1",
    category: "verbs",
    title: { de: "Das -s in der 3. Person", en: "The 3rd person -s" },
    explanation: {
      de: "Im Präsens bekommt das Verb bei he/she/it ein -s am Ende. Das ist eine der häufigsten Fehlerquellen.",
      en: "In the present tense, verbs add -s after he/she/it. One of the most common error sources.",
    },
    rules: {
      de: [
        "Standard: + s → he plays, she works, it runs",
        "Endet auf -s, -ss, -sh, -ch, -x, -o: + es → he watches, she goes, it teaches",
        "Endet auf Konsonant + y: y → ies → she studies, he tries",
        "Sonderformen: have→has, do→does, go→goes",
      ],
      en: [
        "Default: + s → he plays, she works",
        "Ends in -s, -ss, -sh, -ch, -x, -o: + es → he watches, she goes",
        "Ends in consonant + y: y → ies → she studies",
        "Irregular: have→has, do→does, go→goes",
      ],
    },
    examples: [
      { ok: "She lives in Berlin.", notOk: "She live in Berlin." },
      { ok: "He plays football.", notOk: "He play football." },
      { ok: "It rains a lot.", note: "es regnet — auch hier -s" },
      { ok: "My brother studies medicine.", notOk: "My brother studys medicine." },
    ],
  },
  {
    id: "he-she-it",
    cefrLevel: "A1",
    category: "pronouns",
    title: { de: "he, she, it", en: "he, she, it" },
    explanation: {
      de: "Im Englischen gibt es kein grammatisches Geschlecht für Dinge — fast alles wird zu 'it'. Personen sind 'he' (männlich) oder 'she' (weiblich).",
      en: "English has no grammatical gender for things — almost everything is 'it'. People are 'he' (male) or 'she' (female).",
    },
    rules: {
      de: [
        "Männliche Person → he",
        "Weibliche Person → she",
        "Ding, Tier (allgemein), abstrakter Begriff → it",
        "Tipp: Auch 'das Kind', 'das Mädchen' (im Deutschen sächlich) sind im Englischen he/she — nach dem biologischen Geschlecht!",
      ],
      en: [
        "Male person → he",
        "Female person → she",
        "Thing, animal (general), abstract concept → it",
        "Tip: even 'das Kind', 'das Mädchen' (neuter in German) are he/she in English — by biological gender!",
      ],
    },
    examples: [
      { ok: "My sister is a doctor. She works at a hospital." },
      { ok: "The cat is hungry. It wants food." },
      { ok: "Where is the book? It is on the table.", notOk: "Where is the book? He is on the table." },
      { ok: "Anna and her boyfriend live here. He is German, she is Italian." },
    ],
  },
  {
    id: "in-on-at-place",
    cefrLevel: "A1",
    category: "prepositions",
    title: { de: "in, on, at — Ort", en: "in, on, at — place" },
    explanation: {
      de: "Drei kleine Wörter, die viele falsch verwenden. Faustregel: in (drinnen / im Inneren), on (auf einer Oberfläche), at (an einem Punkt / einer Adresse).",
      en: "Three little words people often mix up. Rule of thumb: in (inside / within), on (on a surface), at (at a point / address).",
    },
    rules: {
      de: [
        "in: drinnen, in einem Land/Stadt/Raum → in Berlin, in the kitchen, in a box",
        "on: auf einer Oberfläche, in einer Liste, im TV → on the table, on the wall, on TV",
        "at: an einer Adresse, an einem genauen Punkt, bei einem Event → at home, at the bus stop, at school",
      ],
      en: [
        "in: inside, in a country/city/room → in Berlin, in the kitchen, in a box",
        "on: on a surface, on a list, on TV → on the table, on the wall, on TV",
        "at: at an address, at a specific point, at an event → at home, at the bus stop, at school",
      ],
    },
    examples: [
      { ok: "The keys are in the drawer." },
      { ok: "The book is on the table.", notOk: "The book is in the table." },
      { ok: "She is at the bus stop.", notOk: "She is on the bus stop." },
      { ok: "He works at home.", note: "'at home' ist immer 'at', nie 'in'" },
    ],
    mnemonic: {
      de: "in = drinnen | on = drauf | at = dran/dort",
      en: "in = inside | on = on top | at = at the point",
    },
  },
  {
    id: "in-on-at-time",
    cefrLevel: "A1",
    category: "prepositions",
    title: { de: "in, on, at — Zeit", en: "in, on, at — time" },
    explanation: {
      de: "Bei Zeitangaben gilt: in (Monate, Jahre, Jahreszeiten), on (Tage, Datum), at (Uhrzeit, Feiertage).",
      en: "For time: in (months, years, seasons), on (days, dates), at (clock time, holidays).",
    },
    rules: {
      de: [
        "in: in May, in 2026, in summer, in the morning",
        "on: on Monday, on 5 May, on my birthday",
        "at: at 7 o'clock, at noon, at Christmas, at the weekend",
      ],
      en: [
        "in: in May, in 2026, in summer, in the morning",
        "on: on Monday, on 5 May, on my birthday",
        "at: at 7 o'clock, at noon, at Christmas, at the weekend",
      ],
    },
    examples: [
      { ok: "I'll see you on Friday.", notOk: "I'll see you in Friday." },
      { ok: "She gets up at 7.", notOk: "She gets up on 7." },
      { ok: "We met in 2020." },
      { ok: "The film starts at 8 p.m." },
    ],
  },
  {
    id: "ing-form",
    cefrLevel: "A1",
    category: "verbs",
    title: { de: "Die -ing-Form (Verlaufsform)", en: "The -ing form (continuous)" },
    explanation: {
      de: "Die -ing-Form benutzt man für das, was GERADE JETZT passiert (Verlaufsform). Im Deutschen haben wir das nicht direkt — wir sagen einfach 'ich lese'.",
      en: "The -ing form is used for what's happening RIGHT NOW (continuous). German doesn't have a direct equivalent — Germans just say 'ich lese'.",
    },
    rules: {
      de: [
        "Standard: Verb + ing → playing, working, reading",
        "Endet auf -e: e weg, + ing → make → making, write → writing",
        "Kurzes Verb mit Konsonant am Ende: Konsonant verdoppeln → run → running, sit → sitting",
        "Verwendet mit am/is/are: I am playing, she is reading, they are running",
      ],
      en: [
        "Default: verb + ing → playing, working, reading",
        "Ends in -e: drop e, + ing → make → making, write → writing",
        "Short verb with consonant ending: double consonant → run → running",
        "Used with am/is/are: I am playing, she is reading, they are running",
      ],
    },
    examples: [
      { ok: "I am reading a book.", note: "ich lese gerade" },
      { ok: "She is making dinner.", notOk: "She is makeing dinner." },
      { ok: "They are running in the park.", notOk: "They are runing in the park." },
    ],
  },
];

const A2: GrammarTopic[] = [
  {
    id: "past-simple",
    cefrLevel: "A2",
    category: "tenses",
    title: { de: "Past simple — Vergangenheit", en: "Past simple — past tense" },
    explanation: {
      de: "Wird benutzt für abgeschlossene Handlungen in der Vergangenheit, oft mit Zeitangabe (yesterday, last week, in 2010).",
      en: "Used for finished actions in the past, often with a time marker (yesterday, last week, in 2010).",
    },
    rules: {
      de: [
        "Regelmäßig: + ed → played, worked, watched",
        "Endet auf -e: nur + d → liked, lived",
        "Endet auf Konsonant + y: y → ied → studied, tried",
        "Unregelmäßig: 2. Form lernen — go → went, see → saw, eat → ate",
        "Frage / Verneinung: did / didn't + Infinitiv → Did you go? I didn't see her.",
      ],
      en: [
        "Regular: + ed → played, worked, watched",
        "Ends in -e: just + d → liked, lived",
        "Ends in consonant + y: y → ied → studied, tried",
        "Irregular: learn the 2nd form — go → went, see → saw, eat → ate",
        "Question / negative: did / didn't + infinitive → Did you go? I didn't see her.",
      ],
    },
    examples: [
      { ok: "I watched a film yesterday." },
      { ok: "She went to Berlin last week.", notOk: "She goed to Berlin last week." },
      { ok: "Did you see the news?", notOk: "Saw you the news?" },
      { ok: "I didn't like the food.", notOk: "I didn't liked the food." },
    ],
  },
  {
    id: "present-perfect-basic",
    cefrLevel: "A2",
    category: "tenses",
    title: { de: "Present perfect — Einstieg", en: "Present perfect — basics" },
    explanation: {
      de: "Wird benutzt, wenn die Handlung in der Vergangenheit liegt, aber Bezug zur Gegenwart hat — oft mit ever, never, just, already.",
      en: "Used when an action is past but connected to the present — often with ever, never, just, already.",
    },
    rules: {
      de: [
        "Bildung: have/has + 3. Form (past participle)",
        "I/you/we/they have eaten · he/she/it has eaten",
        "ever / never: Have you ever been to Paris? · I have never tried sushi.",
        "just / already: I have just arrived. · She has already left.",
        "Achtung Deutsch: Wir benutzen das Perfekt viel öfter als das Englische — auf Englisch oft Past Simple verwenden.",
      ],
      en: [
        "Form: have/has + past participle (3rd form)",
        "I/you/we/they have eaten · he/she/it has eaten",
        "ever / never: Have you ever been to Paris? · I have never tried sushi.",
        "just / already: I have just arrived. · She has already left.",
        "German caveat: Germans use Perfekt much more often than English — in English, often use Past Simple instead.",
      ],
    },
    examples: [
      { ok: "I have lost my keys.", note: "und ich habe sie immer noch nicht" },
      { ok: "She has just called me." },
      {
        ok: "I went to the cinema yesterday.",
        notOk: "I have gone to the cinema yesterday.",
        note: "Mit 'yesterday' immer Past Simple, nicht Present Perfect",
      },
    ],
  },
  {
    id: "comparative-superlative",
    cefrLevel: "A2",
    category: "verbs",
    title: { de: "Komparativ und Superlativ", en: "Comparative and superlative" },
    explanation: {
      de: "Vergleiche bildet man je nach Adjektiv-Länge unterschiedlich.",
      en: "Comparatives change form based on the adjective's length.",
    },
    rules: {
      de: [
        "Kurz (1 Silbe): + er / + est → fast → faster → fastest",
        "Endet auf -y: y → ier / iest → happy → happier → happiest",
        "Lang (2+ Silben, oft): more / most + Adjektiv → more interesting → most interesting",
        "Unregelmäßig: good → better → best, bad → worse → worst, far → further → furthest",
      ],
      en: [
        "Short (1 syllable): + er / + est → fast → faster → fastest",
        "Ends in -y: y → ier / iest → happy → happier → happiest",
        "Long (2+ syllables, usually): more / most + adjective → more interesting → most interesting",
        "Irregular: good → better → best, bad → worse → worst, far → further → furthest",
      ],
    },
    examples: [
      { ok: "She is taller than me." },
      { ok: "This is the most expensive restaurant in town.", notOk: "This is the expensivest restaurant in town." },
      { ok: "Today is hotter than yesterday." },
      { ok: "He is the best player on the team." },
    ],
  },
  {
    id: "going-to-future",
    cefrLevel: "A2",
    category: "tenses",
    title: { de: "going to — geplante Zukunft", en: "going to — planned future" },
    explanation: {
      de: "Verwendet für geplante Handlungen oder klare Vorhersagen aufgrund aktueller Beweise.",
      en: "Used for planned actions or strong predictions based on current evidence.",
    },
    rules: {
      de: [
        "Bildung: am/is/are + going to + Infinitiv",
        "Pläne: I am going to learn Spanish next year.",
        "Vorhersagen: Look at those clouds — it's going to rain.",
        "Frage: Is she going to come? · Verneinung: I am not going to wait.",
      ],
      en: [
        "Form: am/is/are + going to + infinitive",
        "Plans: I am going to learn Spanish next year.",
        "Predictions: Look at those clouds — it's going to rain.",
        "Question: Is she going to come? · Negative: I am not going to wait.",
      ],
    },
    examples: [
      { ok: "We are going to move next month." },
      { ok: "He's going to be a great singer.", note: "Vorhersage" },
      { ok: "Are you going to come to the party?", notOk: "You going to come to the party?" },
    ],
  },
  {
    id: "modal-can-must-should",
    cefrLevel: "A2",
    category: "modals",
    title: { de: "can, must, should", en: "can, must, should" },
    explanation: {
      de: "Modalverben zeigen Fähigkeit, Pflicht oder Empfehlung. Wichtig: Kein -s in der 3. Person, kein 'to' nach dem Modal.",
      en: "Modals show ability, obligation, or advice. Important: no -s in 3rd person, no 'to' after the modal.",
    },
    rules: {
      de: [
        "can = können (Fähigkeit, Erlaubnis): I can swim. · Can I help you?",
        "must = müssen (Pflicht, oft persönlich): I must call my mother.",
        "should = sollte (Empfehlung): You should see a doctor.",
        "WICHTIG: Nach Modal kommt der Infinitiv ohne 'to': She can swim — NICHT 'She cans to swim'.",
      ],
      en: [
        "can = can (ability, permission): I can swim. · Can I help you?",
        "must = must (obligation, often personal): I must call my mother.",
        "should = should (advice): You should see a doctor.",
        "IMPORTANT: After a modal, infinitive without 'to': She can swim — NOT 'She cans to swim'.",
      ],
    },
    examples: [
      { ok: "She can speak three languages.", notOk: "She cans speak three languages." },
      { ok: "You should rest more.", notOk: "You should to rest more." },
      { ok: "We must leave now." },
    ],
  },
];

const B1: GrammarTopic[] = [
  {
    id: "present-perfect-vs-past-simple",
    cefrLevel: "B1",
    category: "tenses",
    title: { de: "Present perfect vs. past simple", en: "Present perfect vs past simple" },
    explanation: {
      de: "Klassische Stolperfalle für deutsche Sprecher: Wir bilden im Deutschen oft das Perfekt, im Englischen muss aber das Past Simple verwendet werden, wenn ein konkreter Zeitpunkt in der Vergangenheit erwähnt wird.",
      en: "Classic German-speaker trap: Germans often use Perfekt where English needs the Past Simple, especially when a specific past time is mentioned.",
    },
    rules: {
      de: [
        "Konkreter Zeitpunkt (yesterday, in 2020, last week) → IMMER Past Simple",
        "Verbindung zur Gegenwart, kein konkreter Zeitpunkt → Present Perfect",
        "since / for → meistens Present Perfect: I have lived here for 5 years.",
        "Erfahrungen / Lebenszeit: Present Perfect: Have you ever been to London?",
      ],
      en: [
        "Specific past time (yesterday, in 2020, last week) → ALWAYS Past Simple",
        "Connection to present, no specific time → Present Perfect",
        "since / for → usually Present Perfect: I have lived here for 5 years.",
        "Life experiences: Present Perfect: Have you ever been to London?",
      ],
    },
    examples: [
      {
        ok: "I went to Italy last summer.",
        notOk: "I have gone to Italy last summer.",
        note: "Mit 'last summer' nie Present Perfect",
      },
      { ok: "I have been to Italy three times.", note: "Lebenserfahrung — kein konkreter Zeitpunkt" },
      {
        ok: "She has lived in Berlin since 2018.",
        notOk: "She lives in Berlin since 2018.",
        note: "since/for → Present Perfect",
      },
    ],
    mnemonic: {
      de: "Faustregel: Wenn 'yesterday/last…/ago' im Satz vorkommt → Past Simple. Sonst eher Present Perfect.",
      en: "Rule of thumb: 'yesterday/last…/ago' in the sentence → Past Simple. Otherwise more likely Present Perfect.",
    },
  },
  {
    id: "first-conditional",
    cefrLevel: "B1",
    category: "conditionals",
    title: { de: "1st conditional — reale Zukunft", en: "1st conditional — real future" },
    explanation: {
      de: "Wird benutzt für realistische zukünftige Bedingungen (es ist möglich, dass …).",
      en: "Used for realistic future conditions (it's possible that …).",
    },
    rules: {
      de: [
        "Form: If + Present Simple, will + Infinitiv",
        "If it rains, we will stay at home.",
        "Achtung: Im if-Teil NIE 'will' verwenden!",
      ],
      en: [
        "Form: If + Present Simple, will + infinitive",
        "If it rains, we will stay at home.",
        "Watch out: NEVER use 'will' in the if-clause!",
      ],
    },
    examples: [
      { ok: "If you call me, I will help you.", notOk: "If you will call me, I will help you." },
      { ok: "She will pass if she studies." },
    ],
  },
  {
    id: "second-conditional",
    cefrLevel: "B1",
    category: "conditionals",
    title: { de: "2nd conditional — irreale Gegenwart", en: "2nd conditional — unreal present" },
    explanation: {
      de: "Wird benutzt für hypothetische / unwahrscheinliche Situationen ('wenn ich Millionär wäre …').",
      en: "Used for hypothetical / unlikely situations ('if I were a millionaire …').",
    },
    rules: {
      de: [
        "Form: If + Past Simple, would + Infinitiv",
        "If I had more money, I would travel.",
        "'were' für ALLE Personen (auch I/he/she/it) — formell: If I were rich …",
      ],
      en: [
        "Form: If + Past Simple, would + infinitive",
        "If I had more money, I would travel.",
        "'were' for ALL persons (incl. I/he/she/it) — formal: If I were rich …",
      ],
    },
    examples: [
      { ok: "If I knew the answer, I would tell you." },
      { ok: "If I were you, I would apologise.", note: "'were' statt 'was' — formelles Englisch" },
    ],
  },
  {
    id: "passive-voice-basic",
    cefrLevel: "B1",
    category: "passive",
    title: { de: "Passiv (Grundform)", en: "Passive voice (basic)" },
    explanation: {
      de: "Wird benutzt, wenn das Objekt der Handlung wichtiger ist als der Handelnde.",
      en: "Used when the object of the action matters more than who did it.",
    },
    rules: {
      de: [
        "Form: be + 3. Form (past participle)",
        "Present: The book is read by many people.",
        "Past: The window was broken yesterday.",
        "Wer es gemacht hat: optional mit 'by': … by the children.",
      ],
      en: [
        "Form: be + past participle (3rd form)",
        "Present: The book is read by many people.",
        "Past: The window was broken yesterday.",
        "Who did it: optional with 'by': … by the children.",
      ],
    },
    examples: [
      { ok: "English is spoken in many countries." },
      { ok: "The cake was eaten quickly.", notOk: "The cake was ate quickly.", note: "ate ist Past Simple — Passiv braucht das past participle 'eaten'" },
      { ok: "The car was repaired by my brother." },
    ],
  },
  {
    id: "gerund-vs-infinitive",
    cefrLevel: "B1",
    category: "verbs",
    title: { de: "Verb + -ing oder Verb + to?", en: "Verb + -ing or verb + to?" },
    explanation: {
      de: "Manche Verben werden mit -ing-Form gefolgt, andere mit Infinitiv. Das muss man lernen, aber es gibt Muster.",
      en: "Some verbs are followed by -ing, others by the infinitive. You have to learn it, but there are patterns.",
    },
    rules: {
      de: [
        "+ -ing: enjoy, finish, avoid, suggest, mind → I enjoy reading.",
        "+ to: want, decide, plan, hope, learn → I want to read.",
        "Beides möglich (gleiche Bedeutung): like, love, hate, prefer, start, begin",
        "Beides möglich (andere Bedeutung): stop, remember, try",
      ],
      en: [
        "+ -ing: enjoy, finish, avoid, suggest, mind → I enjoy reading.",
        "+ to: want, decide, plan, hope, learn → I want to read.",
        "Either (same meaning): like, love, hate, prefer, start, begin",
        "Either (different meaning): stop, remember, try",
      ],
    },
    examples: [
      { ok: "She enjoys swimming.", notOk: "She enjoys to swim." },
      { ok: "I want to leave.", notOk: "I want leaving." },
      { ok: "He stopped smoking.", note: "= er hörte auf zu rauchen" },
      { ok: "He stopped to smoke.", note: "= er hielt an, UM zu rauchen — andere Bedeutung!" },
    ],
  },
];

const B2: GrammarTopic[] = [
  {
    id: "third-conditional",
    cefrLevel: "B2",
    category: "conditionals",
    title: { de: "3rd conditional — irreale Vergangenheit", en: "3rd conditional — unreal past" },
    explanation: {
      de: "Wird benutzt für hypothetische Situationen in der Vergangenheit ('wenn ich gewusst hätte, hätte ich …').",
      en: "Used for hypothetical past situations ('if I had known, I would have …').",
    },
    rules: {
      de: [
        "Form: If + Past Perfect, would have + Past Participle",
        "If I had known, I would have called you.",
        "Beschreibt Dinge, die NICHT passiert sind.",
      ],
      en: [
        "Form: If + Past Perfect, would have + past participle",
        "If I had known, I would have called you.",
        "Describes things that DID NOT happen.",
      ],
    },
    examples: [
      { ok: "If she had studied, she would have passed.", note: "sie hat aber nicht gelernt → ist durchgefallen" },
      { ok: "If we had left earlier, we wouldn't have missed the train." },
    ],
  },
  {
    id: "reported-speech-full",
    cefrLevel: "B2",
    category: "discourse",
    title: { de: "Indirekte Rede (vollständig)", en: "Reported speech (full)" },
    explanation: {
      de: "Wenn man berichtet, was jemand gesagt hat, verschiebt sich oft die Zeitform 'einen Schritt zurück' (backshift).",
      en: "When reporting what someone said, the tense usually shifts 'one step back' (backshift).",
    },
    rules: {
      de: [
        "Present Simple → Past Simple: 'I work' → He said he worked",
        "Present Continuous → Past Continuous: 'I am working' → He said he was working",
        "Past Simple → Past Perfect: 'I worked' → He said he had worked",
        "will → would, can → could, must → had to",
        "Zeitausdrücke ändern sich: today → that day, tomorrow → the next day",
      ],
      en: [
        "Present Simple → Past Simple: 'I work' → He said he worked",
        "Present Continuous → Past Continuous: 'I am working' → He said he was working",
        "Past Simple → Past Perfect: 'I worked' → He said he had worked",
        "will → would, can → could, must → had to",
        "Time expressions shift: today → that day, tomorrow → the next day",
      ],
    },
    examples: [
      { ok: "Anna said she liked coffee.", note: "ursprünglich: 'I like coffee'" },
      { ok: "He told me he had seen the film." },
      { ok: "She said she would come tomorrow.", note: "wenn 'tomorrow' relativ zur Originalrede ist — sonst 'the next day'" },
    ],
  },
  {
    id: "modal-perfects",
    cefrLevel: "B2",
    category: "modals",
    title: { de: "must have / should have / could have …", en: "must have / should have / could have …" },
    explanation: {
      de: "Modal + have + 3. Form drückt Spekulation oder Bedauern über vergangene Ereignisse aus.",
      en: "Modal + have + past participle expresses speculation or regret about past events.",
    },
    rules: {
      de: [
        "must have + done = es muss passiert sein (sichere Spekulation): She must have left already.",
        "should have + done = hätte tun sollen (Bedauern): I should have studied more.",
        "could have + done = hätte tun können: He could have helped.",
        "might have + done = könnte (vielleicht) getan haben: They might have forgotten.",
      ],
      en: [
        "must have + done = it must have happened (sure speculation): She must have left already.",
        "should have + done = should have done (regret): I should have studied more.",
        "could have + done = could have done: He could have helped.",
        "might have + done = might have done: They might have forgotten.",
      ],
    },
    examples: [
      { ok: "You should have called me.", note: "= du hättest mich anrufen sollen, hast es aber nicht" },
      { ok: "She must have missed the bus.", note: "= sie hat sicher den Bus verpasst" },
      { ok: "I could have won, but I didn't try hard enough." },
    ],
  },
];

export const GRAMMAR_TOPICS: GrammarTopic[] = [...A1, ...A2, ...B1, ...B2];

export function topicsForLevel(level: CefrLevel): GrammarTopic[] {
  return GRAMMAR_TOPICS.filter((t) => t.cefrLevel === level);
}

export function getTopic(id: string): GrammarTopic | null {
  return GRAMMAR_TOPICS.find((t) => t.id === id) ?? null;
}

/**
 * Looks a topic up by its English or German title. Grammar drills reach the
 * cloze generator as `{ title, explanation }` only (see app/lessons/page.tsx),
 * so the title is the key back to the topic's category.
 */
export function findTopicByTitle(title: string): GrammarTopic | null {
  const wanted = title.trim().toLowerCase();
  return (
    GRAMMAR_TOPICS.find(
      (t) => t.title.en.toLowerCase() === wanted || t.title.de.toLowerCase() === wanted
    ) ?? null
  );
}
