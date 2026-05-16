// B1 starter pack — Threshold level (~2,000 words total).
// Selected from Cambridge English Profile (B1 Preliminary / PET) ∩ Oxford 3000 B1.
// Themes: work + career, education, health, travel deeper, feelings, problems & solutions,
// discourse markers, common phrasal verbs, useful intermediate adjectives.

import type { CuratedSet, CuratedWord } from "./a1";

const workCareer: CuratedWord[] = [
  { word: "career", translation: "Karriere / Laufbahn", definition: "the work you do over a long period of your life", exampleSentence: "She has built a successful career in journalism." },
  { word: "experience", translation: "Erfahrung", definition: "knowledge or skill you gain by doing something", exampleSentence: "Do you have any experience in marketing?" },
  { word: "skill", translation: "Fähigkeit", definition: "an ability to do something well", exampleSentence: "Communication is an important skill at work." },
  { word: "responsibility", translation: "Verantwortung", definition: "a duty you must take care of", exampleSentence: "Looking after the team is my responsibility." },
  { word: "deadline", translation: "Frist / Stichtag", definition: "the latest time something must be finished by", exampleSentence: "We have a tight deadline this week." },
  { word: "interview", translation: "Vorstellungsgespräch", definition: "a formal meeting where someone is asked questions", exampleSentence: "I have a job interview tomorrow." },
  { word: "promotion", translation: "Beförderung", definition: "moving to a higher job position", exampleSentence: "He got a promotion last month." },
  { word: "income", translation: "Einkommen", definition: "the money you receive regularly from work", exampleSentence: "Their income is enough to cover the bills." },
  { word: "industry", translation: "Branche / Industrie", definition: "a particular type of business or production", exampleSentence: "She works in the music industry." },
];

const education: CuratedWord[] = [
  { word: "subject", translation: "Fach", definition: "an area of study", exampleSentence: "Maths is my favourite subject." },
  { word: "degree", translation: "Studienabschluss", definition: "a qualification from a university", exampleSentence: "She has a degree in psychology." },
  { word: "research", translation: "Forschung", definition: "careful study to find out new information", exampleSentence: "He's doing research on climate change." },
  { word: "to graduate", translation: "abschließen / graduieren", definition: "to finish university successfully", exampleSentence: "I graduated three years ago." },
  { word: "knowledge", translation: "Wissen", definition: "information and understanding you have", exampleSentence: "Her knowledge of history is impressive." },
  { word: "to improve", translation: "verbessern", definition: "to get better, or make something better", exampleSentence: "I want to improve my pronunciation." },
];

const health: CuratedWord[] = [
  { word: "exercise", translation: "Sport / Übung", definition: "physical activity that keeps you fit", exampleSentence: "I do exercise three times a week." },
  { word: "healthy", translation: "gesund", definition: "good for your body or mind", exampleSentence: "Vegetables are healthy." },
  { word: "ill", translation: "krank", definition: "not feeling well", exampleSentence: "She was ill last week." },
  { word: "pain", translation: "Schmerz", definition: "an unpleasant feeling in your body", exampleSentence: "I have a pain in my back." },
  { word: "medicine", translation: "Medizin / Medikament", definition: "something you take when you are ill", exampleSentence: "Take this medicine twice a day." },
  { word: "to suffer", translation: "leiden", definition: "to experience something unpleasant", exampleSentence: "He suffers from headaches." },
];

const travelDeeper: CuratedWord[] = [
  { word: "journey", translation: "Reise (Strecke)", definition: "the act of travelling from one place to another", exampleSentence: "The journey took six hours." },
  { word: "to explore", translation: "erkunden", definition: "to look around a place to learn about it", exampleSentence: "We explored the old city centre." },
  { word: "scenery", translation: "Landschaft (Anblick)", definition: "the natural beauty you see in a place", exampleSentence: "The mountain scenery is amazing." },
  { word: "abroad", translation: "im / ins Ausland", definition: "in or to another country", exampleSentence: "She has lived abroad for two years." },
  { word: "to recommend", translation: "empfehlen", definition: "to suggest that something is good", exampleSentence: "I recommend the seafood restaurant." },
  { word: "delay", translation: "Verspätung", definition: "a situation where something happens later than expected", exampleSentence: "There was a long delay at the airport." },
  { word: "to complain", translation: "sich beschweren", definition: "to say you are unhappy about something", exampleSentence: "He complained about the cold soup." },
];

const feelings: CuratedWord[] = [
  { word: "anxious", translation: "ängstlich / besorgt", definition: "feeling worried about something", exampleSentence: "I'm a bit anxious about the test." },
  { word: "confident", translation: "selbstbewusst", definition: "sure of yourself and your abilities", exampleSentence: "She seems confident on stage." },
  { word: "disappointed", translation: "enttäuscht", definition: "sad because something didn't happen as you hoped", exampleSentence: "He was disappointed with the result." },
  { word: "excited", translation: "aufgeregt / begeistert", definition: "feeling very happy about something coming up", exampleSentence: "We're excited about the trip." },
  { word: "embarrassed", translation: "verlegen / peinlich berührt", definition: "feeling shy or uncomfortable in front of others", exampleSentence: "I felt embarrassed when I forgot her name." },
  { word: "to worry", translation: "sich Sorgen machen", definition: "to think anxiously about problems", exampleSentence: "Don't worry — everything will be fine." },
];

const problems: CuratedWord[] = [
  { word: "issue", translation: "Problem / Thema", definition: "an important topic or problem", exampleSentence: "We need to discuss this issue." },
  { word: "to solve", translation: "lösen", definition: "to find an answer to a problem", exampleSentence: "Can you solve this puzzle?" },
  { word: "to suggest", translation: "vorschlagen", definition: "to offer an idea for someone to consider", exampleSentence: "I suggest we leave early." },
  { word: "advice", translation: "Rat / Ratschlag", definition: "an opinion someone gives you about what to do", exampleSentence: "Thanks for your advice." },
  { word: "to avoid", translation: "vermeiden", definition: "to stay away from something", exampleSentence: "Try to avoid sugary drinks." },
  { word: "mistake", translation: "Fehler", definition: "something done wrong", exampleSentence: "Everyone makes mistakes." },
  { word: "to deal with", translation: "umgehen mit / bewältigen", definition: "to handle a problem or person", exampleSentence: "I'll deal with this later." },
];

const discourseMarkers: CuratedWord[] = [
  { word: "for example", translation: "zum Beispiel", definition: "used to introduce an illustration", exampleSentence: "Many fruits, for example apples, are good for you." },
  { word: "in fact", translation: "tatsächlich", definition: "used to add a true or surprising detail", exampleSentence: "It looks easy, but in fact it's quite hard." },
  { word: "in addition", translation: "zusätzlich / außerdem", definition: "used to add more information", exampleSentence: "It's cheap, and in addition, it's fast." },
  { word: "on the other hand", translation: "andererseits", definition: "used to introduce a contrasting idea", exampleSentence: "It's small. On the other hand, it's very efficient." },
  { word: "as a result", translation: "infolgedessen", definition: "because of that", exampleSentence: "It rained, and as a result, the match was cancelled." },
  { word: "actually", translation: "eigentlich", definition: "in fact; to give a true statement", exampleSentence: "Actually, I prefer tea to coffee." },
  { word: "rather than", translation: "anstatt", definition: "instead of", exampleSentence: "I'd walk rather than take the bus." },
];

const phrasalVerbs: CuratedWord[] = [
  { word: "to put off", translation: "verschieben / aufschieben", definition: "to delay doing something", exampleSentence: "Don't put off the work — do it now." },
  { word: "to give in", translation: "nachgeben", definition: "to stop trying to fight something", exampleSentence: "She kept asking until I gave in." },
  { word: "to look forward to", translation: "sich freuen auf", definition: "to feel happy about something that will happen", exampleSentence: "I'm looking forward to the holiday." },
  { word: "to take part", translation: "teilnehmen", definition: "to be involved in an activity", exampleSentence: "Will you take part in the meeting?" },
  { word: "to come up with", translation: "sich ausdenken", definition: "to think of an idea or solution", exampleSentence: "She came up with a brilliant plan." },
  { word: "to set up", translation: "einrichten / gründen", definition: "to start or arrange something", exampleSentence: "They set up a small business." },
  { word: "to bring up", translation: "ansprechen / aufziehen", definition: "to mention a topic; or, to raise children", exampleSentence: "Please don't bring up that subject." },
  { word: "to figure out", translation: "herausfinden / verstehen", definition: "to understand something after thinking", exampleSentence: "I can't figure out how this works." },
];

const grammarVerbs: CuratedWord[] = [
  { word: "to mention", translation: "erwähnen", definition: "to refer to something briefly", exampleSentence: "She mentioned the meeting yesterday." },
  { word: "to consider", translation: "in Betracht ziehen", definition: "to think carefully about something", exampleSentence: "We're considering moving to Berlin." },
  { word: "to allow", translation: "erlauben", definition: "to let someone do something", exampleSentence: "Smoking is not allowed here." },
  { word: "to manage", translation: "schaffen / leiten", definition: "to succeed in doing something difficult", exampleSentence: "I managed to finish on time." },
  { word: "to provide", translation: "zur Verfügung stellen", definition: "to give what is needed", exampleSentence: "The hotel provides free breakfast." },
  { word: "to require", translation: "verlangen / erfordern", definition: "to need something", exampleSentence: "This job requires patience." },
  { word: "to prefer", translation: "bevorzugen", definition: "to like one thing more than another", exampleSentence: "I prefer tea to coffee." },
  { word: "to expect", translation: "erwarten", definition: "to think that something will happen", exampleSentence: "I expect to arrive at six." },
];

const culture: CuratedWord[] = [
  { word: "novel", translation: "Roman", definition: "a long fictional book", exampleSentence: "I'm reading a great novel." },
  { word: "author", translation: "Autor:in", definition: "a person who writes books", exampleSentence: "Who is the author of this book?" },
  { word: "concert", translation: "Konzert", definition: "a live music performance", exampleSentence: "The concert starts at eight." },
  { word: "band", translation: "Band", definition: "a group of musicians", exampleSentence: "What's your favourite band?" },
  { word: "actor", translation: "Schauspieler:in", definition: "a person who performs in films or plays", exampleSentence: "He's a famous British actor." },
  { word: "scene", translation: "Szene", definition: "a single section of a film or play", exampleSentence: "That scene was very emotional." },
  { word: "plot", translation: "Handlung", definition: "the story of a book or film", exampleSentence: "The plot was a bit confusing." },
];

const media: CuratedWord[] = [
  { word: "news", translation: "Nachrichten", definition: "information about recent events", exampleSentence: "I read the news every morning." },
  { word: "headline", translation: "Schlagzeile", definition: "the title of a news story", exampleSentence: "The headline shocked everyone." },
  { word: "article", translation: "Artikel", definition: "a piece of writing in a paper or magazine", exampleSentence: "I read an article about climate change." },
  { word: "social media", translation: "soziale Medien", definition: "websites where people share posts", exampleSentence: "She spends too much time on social media." },
  { word: "post", translation: "Beitrag", definition: "something shared on social media", exampleSentence: "Did you see my post?" },
];

const techInternet: CuratedWord[] = [
  { word: "website", translation: "Webseite", definition: "a place on the internet", exampleSentence: "Check our website for more details." },
  { word: "app", translation: "App", definition: "a small program on a phone", exampleSentence: "I use this app every day." },
  { word: "to log in", translation: "sich anmelden", definition: "to enter a username and password", exampleSentence: "Please log in to continue." },
  { word: "password", translation: "Passwort", definition: "a secret word to access an account", exampleSentence: "I forgot my password." },
  { word: "screen", translation: "Bildschirm", definition: "the surface of a phone or computer", exampleSentence: "My screen is broken." },
  { word: "to share", translation: "teilen", definition: "to send something to others online", exampleSentence: "She shared the photo with friends." },
];

const relationships: CuratedWord[] = [
  { word: "to get to know", translation: "kennenlernen", definition: "to start to know someone", exampleSentence: "It's nice to get to know you." },
  { word: "to get on with", translation: "auskommen mit", definition: "to have a friendly relationship", exampleSentence: "I get on well with my neighbours." },
  { word: "to fall in love", translation: "sich verlieben", definition: "to start loving someone romantically", exampleSentence: "They fell in love at university." },
  { word: "to break up", translation: "Schluss machen", definition: "to end a romantic relationship", exampleSentence: "They broke up last month." },
  { word: "argument", translation: "Streit / Argument", definition: "a serious disagreement", exampleSentence: "We had a small argument." },
  { word: "to apologise", translation: "sich entschuldigen", definition: "to say you are sorry", exampleSentence: "I apologise for being late." },
];

const complaint: CuratedWord[] = [
  { word: "complaint", translation: "Beschwerde", definition: "a statement that something is wrong", exampleSentence: "I'd like to make a complaint." },
  { word: "refund", translation: "Rückerstattung", definition: "money returned because something was wrong", exampleSentence: "Can I get a refund?" },
  { word: "to exchange", translation: "umtauschen", definition: "to give something back and get a different one", exampleSentence: "Can I exchange this shirt?" },
  { word: "receipt", translation: "Quittung / Beleg", definition: "the paper that shows you paid", exampleSentence: "Keep your receipt, please." },
  { word: "guarantee", translation: "Garantie", definition: "a promise that something will be fixed if it breaks", exampleSentence: "There's a two-year guarantee." },
];

const usefulNouns: CuratedWord[] = [
  { word: "opportunity", translation: "Gelegenheit / Chance", definition: "a chance to do something", exampleSentence: "This is a great opportunity." },
  { word: "challenge", translation: "Herausforderung", definition: "something difficult that tests your abilities", exampleSentence: "Learning English is a challenge." },
  { word: "situation", translation: "Situation / Lage", definition: "the state of things at a certain time", exampleSentence: "It's a complicated situation." },
  { word: "result", translation: "Ergebnis", definition: "something that happens because of an action", exampleSentence: "The result of the test was good." },
  { word: "purpose", translation: "Zweck / Ziel", definition: "the reason something is done", exampleSentence: "What's the purpose of this meeting?" },
  { word: "effort", translation: "Anstrengung / Mühe", definition: "the energy you put into doing something", exampleSentence: "It takes effort to learn a language." },
  { word: "progress", translation: "Fortschritt", definition: "moving forward or improving", exampleSentence: "You're making good progress." },
];

export const B1_SET: CuratedSet = {
  id: "b1-starter",
  cefrLevel: "B1",
  title: { de: "B1 Aufbauwortschatz", en: "B1 building blocks" },
  description: {
    de: "Über 100 Wörter für B1 — Karriere, Bildung, Gesundheit, Reisen, Gefühle, Probleme, Kultur, Medien, Internet, Beziehungen, Reklamation, Diskursmarker, phrasal verbs (Cambridge PET + EVP).",
    en: "100+ words at B1 — career, education, health, travel, feelings, problems, culture, media, internet, relationships, complaints, discourse markers, phrasal verbs (Cambridge PET + EVP).",
  },
  words: [
    ...workCareer,
    ...education,
    ...health,
    ...travelDeeper,
    ...feelings,
    ...problems,
    ...culture,
    ...media,
    ...techInternet,
    ...relationships,
    ...complaint,
    ...discourseMarkers,
    ...phrasalVerbs,
    ...grammarVerbs,
    ...usefulNouns,
  ],
};
