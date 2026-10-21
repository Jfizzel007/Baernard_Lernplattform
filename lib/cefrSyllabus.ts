// Single source of truth for the CEFR syllabus (topics + grammar) per level.
// Sourced from:
// - Council of Europe CEFR Companion Volume (2020)
// - English Vocabulary Profile (EVP) and English Grammar Profile (EGP)
// - Cambridge YLE / KET / PET / FCE / CAE / CPE wordlists
// - Tracktest CEFR grammar requirements
//
// Used by AI prompt builders so generated cloze, listening, writing, and
// level-test items consistently cover what each level officially requires.

import type { CefrLevel } from "./cefr";

export interface SyllabusEntry {
  topics: string[];   // domains the learner should be able to discuss
  grammar: string[];  // grammar structures the learner should produce
  vocabSize: string;  // human-readable target range
  source: string;     // primary external source
}

export const CEFR_SYLLABUS: Record<CefrLevel, SyllabusEntry> = {
  A1: {
    topics: [
      "personal data (name, age, origin, family)",
      "numbers 1–100",
      "telling the time, dates, weekdays, months",
      "colours, body parts, clothes",
      "rooms in a home, basic furniture",
      "food and drink (basics)",
      "daily routine and simple hobbies",
      "weather (basic)",
      "very simple directions (left/right/straight)",
      "shopping (prices, basics)",
      "greetings and politeness formulas",
    ],
    grammar: [
      "to be / to have got",
      "present simple (all persons)",
      "possessive adjectives + possessive 's",
      "regular and common irregular plurals",
      "articles a/an/the",
      "this/that/these/those",
      "personal + object pronouns",
      "can/can't (ability)",
      "imperatives",
      "there is/there are",
      "do/does for questions and negatives",
      "very basic frequency adverbs (always, sometimes, never)",
      "prepositions of place and time (in, on, at)",
      "like/love/hate + -ing",
      "question words (what, where, when, who, how)",
    ],
    // Cambridge YLE tiers: Starters = Pre-A1, Movers = A1, Flyers = A2.
    vocabSize: "500–700 words (Cambridge YLE Starters + Movers + EVP A1)",
    source: "EVP A1 + Cambridge YLE Starters (Pre-A1) and Movers (A1) wordlists",
  },
  A2: {
    topics: [
      "travel and transport",
      "shopping (extended: prices, sizes, exchanges)",
      "ordering at a restaurant or café",
      "work and basic professional life",
      "school and study",
      "sport and free time",
      "talking about past experiences (simple)",
      "simple future plans",
      "health basics (going to the doctor)",
      "extended living arrangements",
      "giving simple directions",
      "simple phone calls and short emails / postcards",
    ],
    grammar: [
      "past simple (regular + common irregular)",
      "present continuous (also for arranged future)",
      "going-to future",
      "will (basic: predictions, promises)",
      "comparative and superlative adjectives",
      "adverbs of manner",
      "much / many / a lot of / a little / a few",
      "countable vs uncountable nouns",
      "modal verbs: must / mustn't / have to / should / would like",
      "present perfect (basic: ever / never / just)",
      "conjunctions because / so / but / and",
      "infinitive of purpose (to + verb)",
      "reflexive pronouns (basic)",
    ],
    vocabSize: "1,000–1,500 words (Cambridge YLE Flyers + KET + EVP A2)",
    source: "EVP A2 + Cambridge YLE Flyers (A2) and KET wordlists",
  },
  B1: {
    topics: [
      "working life",
      "education and study",
      "culture (films, music, books)",
      "media (basic)",
      "environment (basic)",
      "technology and internet in everyday use",
      "relationships",
      "telling personal stories",
      "plans and ambitions",
      "justifying opinions",
      "solving simple problems (complaints, rescheduling)",
      "health and lifestyle",
      "introduction to formal vs informal register",
    ],
    grammar: [
      "present perfect (full: for/since, already/yet)",
      "present perfect continuous",
      "past continuous + past simple in contrast",
      "used to / would (past habits)",
      "first conditional, second conditional",
      "passive voice (present/past simple)",
      "reported speech (statements, simple questions)",
      "defining relative clauses (who/which/that/where)",
      "modals: might/could/may (probability), must/can't (deduction)",
      "question tags",
      "gerund vs infinitive (verb + -ing or to)",
      "zero conditional",
      "verbs with prepositions, basic phrasal verbs",
    ],
    vocabSize: "2,500–3,000 words (Cambridge PET + EVP B1)",
    source: "EVP B1 + Cambridge PET wordlist",
  },
  B2: {
    topics: [
      "abstract topics",
      "politics (basic), economy (basic)",
      "science and research (basic)",
      "globalisation",
      "environment (in depth)",
      "for/against argumentation",
      "current affairs and news",
      "career and job applications (CV, cover letter, interview)",
      "culture and society",
      "giving talks / presentations",
      "formal correspondence",
      "summarising non-fiction texts",
      "stating hypotheses",
    ],
    grammar: [
      "all conditionals (1st, 2nd, 3rd; intro to mixed)",
      "passive voice (all tenses, incl. passive infinitive/gerund)",
      "reported speech (full incl. reporting verbs: claim, deny, suggest…)",
      "non-defining relative clauses",
      "modal perfects (must have, should have, could have, might have)",
      "future continuous and future perfect",
      "past perfect and past perfect continuous",
      "advanced linking words (however, therefore, although, despite, in spite of, whereas)",
      "wish / if only (all forms)",
      "causative have/get something done",
      "basic inversion (never have I, hardly…)",
      "basic participle clauses",
      "extended phrasal verbs and collocations",
    ],
    vocabSize: "4,000–5,000 words (Cambridge FCE + EVP B2)",
    source: "EVP B2 + Cambridge FCE wordlist",
  },
  C1: {
    topics: [
      "specialised work and study topics",
      "academic writing (essay, report, abstract)",
      "structured argumentation",
      "cultural nuance and idiomatic usage",
      "literature and art criticism (basic)",
      "abstract philosophical themes",
      "negotiation",
      "presenting complex content",
      "reviews and critiques",
      "formal speeches",
      "recognising journalistic genres",
    ],
    grammar: [
      "full inversion (rarely had I, no sooner… than, only when, not only… but also)",
      "mixed conditionals",
      "cleft sentences (it-cleft, what-cleft)",
      "advanced reported speech with subtle reporting verbs",
      "advanced participle constructions (having done, being done)",
      "subjunctive (it is essential that he be…)",
      "advanced modals for speculation and distancing",
      "ellipsis and substitution",
      "advanced determiners (whatever, whoever, however much)",
      "high-specificity collocations",
      "register-switching (formal / informal / academic)",
      "discourse markers",
    ],
    vocabSize: "~8,000 words incl. idioms, collocations, basic specialist terms (EVP C1)",
    source: "EVP C1 (no official Cambridge wordlist beyond CAE)",
  },
  C2: {
    topics: [
      "all topics, including highly specialised domains",
      "literature and poetry",
      "philosophical discussion",
      "language style and rhetoric",
      "translation and language criticism",
      "satirical and ironic texts",
      "academic specialist articles",
      "high-level negotiation",
      "lobbying and diplomacy",
      "legal and scientific texts",
    ],
    grammar: [
      "complete grammatical mastery — emphasis shifts to:",
      "stylistic choices and genre conventions",
      "creative use of language, wordplay",
      "archaic / literary structures",
      "recognising dialect and regional variation (BrE / AmE / AusE)",
      "connotation handling",
      "precise discrimination of near-synonyms",
    ],
    vocabSize: "16,000–20,000 words incl. rare, literary and specialist vocabulary (EVP C2 + CPE)",
    source: "EVP C2 + Cambridge CPE sample materials",
  },
};

/** Format the syllabus for embedding in an LLM prompt. */
export function syllabusForPrompt(level: CefrLevel): string {
  const s = CEFR_SYLLABUS[level];
  return `Topics learners at ${level} should handle (cover at least one per generated set):
${s.topics.map((t) => `  - ${t}`).join("\n")}

Grammar structures expected at ${level}:
${s.grammar.map((g) => `  - ${g}`).join("\n")}

Vocabulary range: ${s.vocabSize}
Source: ${s.source}`;
}

/** Notes for German-speaking learners that apply at most levels (A2+). */
export const GERMAN_PITFALLS = `For German-speaking learners specifically, watch out for these common interference patterns:
- present perfect vs simple past (German Perfekt over-generalises into English)
- since vs for
- word order: no V2 inversion after a fronted adverbial ("Tomorrow I am going…", not "Tomorrow am I going…") and no verb-final subordinate clauses ("…because I was tired", not "…because I tired was")
- false friends: become/bekommen, sensible/sensibel, gift/Gift, eventually/eventuell, actually/aktuell, chef/Chef, handy/Handy, brave/brav, ordinary/ordinär
- pronunciation: th-sounds, w/v contrast, vowel length, syllable stress
- article use (English doesn't always need an article where German does)
- genitive 's vs of`;
