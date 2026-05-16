// False-friends pack for German speakers learning English.
// Tagged as B1 (intermediate) — most are encountered around A2/B1, but the
// confusion happens specifically at intermediate level when learners get bold.
// Sourced from common DE-EN false-friend lists (Swan, *Practical English Usage*).

import type { CuratedSet, CuratedWord } from "./a1";

const verbs: CuratedWord[] = [
  {
    word: "to become",
    translation: "werden (NICHT bekommen!)",
    definition: "to start to be — NOT 'to receive'",
    exampleSentence: "She wants to become a doctor. (NOT 'I become a present.')",
  },
  {
    word: "to get",
    translation: "bekommen / erhalten",
    definition: "to receive — this is what 'bekommen' really means",
    exampleSentence: "I got a present for my birthday.",
  },
  {
    word: "eventually",
    translation: "schließlich (NICHT eventuell!)",
    definition: "in the end, after some time — NOT 'maybe'",
    exampleSentence: "He eventually found the keys. (NOT 'eventuell')",
  },
  {
    word: "possibly / maybe",
    translation: "eventuell / vielleicht",
    definition: "this is what 'eventuell' actually means in English",
    exampleSentence: "We might possibly come tomorrow.",
  },
  {
    word: "actually",
    translation: "tatsächlich (NICHT aktuell!)",
    definition: "in fact, really — NOT 'currently'",
    exampleSentence: "Actually, I prefer tea. (NOT 'aktuell')",
  },
  {
    word: "currently",
    translation: "derzeit / aktuell",
    definition: "this is what 'aktuell' means in English",
    exampleSentence: "She is currently working in Berlin.",
  },
  {
    word: "to control",
    translation: "steuern / beherrschen (NICHT kontrollieren!)",
    definition: "to direct or manage — NOT 'to check'",
    exampleSentence: "She controls a large team. (NOT 'I control my homework' — use 'check'.)",
  },
  {
    word: "to check",
    translation: "kontrollieren / überprüfen",
    definition: "this is what 'kontrollieren' usually means in English",
    exampleSentence: "Please check your spelling.",
  },
];

const nouns: CuratedWord[] = [
  {
    word: "gift",
    translation: "Geschenk (NICHT Gift!)",
    definition: "a present — NOT poison",
    exampleSentence: "Thank you for the lovely gift!",
  },
  {
    word: "poison",
    translation: "Gift",
    definition: "a substance that can kill or harm",
    exampleSentence: "The bottle was labelled 'poison'.",
  },
  {
    word: "chef",
    translation: "Koch / Köchin (NICHT Chef!)",
    definition: "the head cook in a restaurant — NOT a boss",
    exampleSentence: "The chef prepared a wonderful meal.",
  },
  {
    word: "boss",
    translation: "Chef:in / Vorgesetzte:r",
    definition: "the person in charge of you at work",
    exampleSentence: "My boss is on holiday this week.",
  },
  {
    word: "handy",
    translation: "praktisch / griffbereit (NICHT Handy!)",
    definition: "useful, convenient — NOT a mobile phone",
    exampleSentence: "Keep a torch handy in case of a power cut.",
  },
  {
    word: "mobile / cell phone",
    translation: "Handy",
    definition: "what 'Handy' really means in English",
    exampleSentence: "I left my mobile at home.",
  },
  {
    word: "rent",
    translation: "Miete (NICHT Rente!)",
    definition: "money you pay regularly to use a flat or house",
    exampleSentence: "The rent is due on the first of the month.",
  },
  {
    word: "pension",
    translation: "Rente",
    definition: "regular money paid to people after they retire",
    exampleSentence: "He started getting his pension at 67.",
  },
  {
    word: "menu",
    translation: "Speisekarte (NICHT Menü!)",
    definition: "the list of dishes a restaurant offers",
    exampleSentence: "Could I see the menu, please?",
  },
  {
    word: "set meal / fixed menu",
    translation: "Menü (festes Mehrgang-Gericht)",
    definition: "a complete multi-course meal at a fixed price",
    exampleSentence: "The set meal includes a starter and dessert.",
  },
];

const adjectives: CuratedWord[] = [
  {
    word: "sensible",
    translation: "vernünftig (NICHT sensibel!)",
    definition: "showing good judgement — NOT emotionally sensitive",
    exampleSentence: "It's sensible to take an umbrella.",
  },
  {
    word: "sensitive",
    translation: "sensibel / empfindlich",
    definition: "this is what 'sensibel' really means in English",
    exampleSentence: "She is sensitive to criticism.",
  },
  {
    word: "brave",
    translation: "mutig (NICHT brav!)",
    definition: "showing courage — NOT well-behaved",
    exampleSentence: "It was brave of her to speak up.",
  },
  {
    word: "well-behaved",
    translation: "brav / artig",
    definition: "behaving in a good, polite way",
    exampleSentence: "The children were very well-behaved at the party.",
  },
  {
    word: "self-conscious",
    translation: "verlegen / befangen (NICHT selbstbewusst!)",
    definition: "feeling awkwardly aware of yourself — NOT confident",
    exampleSentence: "He felt self-conscious in the new suit.",
  },
  {
    word: "self-confident",
    translation: "selbstbewusst",
    definition: "this is what 'selbstbewusst' means",
    exampleSentence: "She gave a self-confident presentation.",
  },
  {
    word: "ordinary",
    translation: "gewöhnlich (NICHT ordinär!)",
    definition: "normal, not special — NOT vulgar",
    exampleSentence: "It was just an ordinary Monday.",
  },
  {
    word: "vulgar",
    translation: "ordinär / vulgär",
    definition: "rude or in poor taste — what 'ordinär' really means",
    exampleSentence: "His jokes were a bit vulgar.",
  },
];

export const FALSE_FRIENDS_SET: CuratedSet = {
  id: "false-friends-de",
  cefrLevel: "B1",
  title: {
    de: "Falsche Freunde (DE → EN)",
    en: "False friends (DE → EN)",
  },
  description: {
    de: "Klassische Stolperfallen für deutschsprachige Lerner — jeweils mit dem 'echten' englischen Wort als Konterpaar. Ideal um typische Anfängerfehler nachhaltig zu beheben.",
    en: "Classic false-friend traps for German-speaking learners — each pair shows the misleading word AND its true counterpart, so you fix the mistake permanently.",
  },
  words: [...verbs, ...nouns, ...adjectives],
};
