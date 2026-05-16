// Topic-focused vocab packs that cut across CEFR levels.
// Each pack picks ~25 high-value words for a specific real-world scenario.
// Tagged at A2/B1 difficulty so they slot into the daily review stream.

import type { CuratedSet, CuratedWord } from "./a1";

const travelUk: CuratedWord[] = [
  { word: "boarding pass", translation: "Bordkarte", definition: "the document that lets you board a plane", exampleSentence: "Show your boarding pass at the gate." },
  { word: "departure", translation: "Abflug / Abfahrt", definition: "the act of leaving", exampleSentence: "Departure is at half past nine." },
  { word: "arrival", translation: "Ankunft", definition: "the act of arriving at a place", exampleSentence: "Our arrival was delayed by an hour." },
  { word: "to check in", translation: "einchecken", definition: "to register at an airport or hotel", exampleSentence: "We checked in two hours before the flight." },
  { word: "to check out", translation: "auschecken", definition: "to leave a hotel after paying", exampleSentence: "Please check out before 11 a.m." },
  { word: "queue", translation: "Schlange", definition: "(BrE) a line of people waiting", exampleSentence: "There's a long queue for security." },
  { word: "tube", translation: "U-Bahn (London)", definition: "the London Underground", exampleSentence: "Take the tube to King's Cross." },
  { word: "fare", translation: "Fahrpreis", definition: "the price of a transport ticket", exampleSentence: "The fare to the airport is £15." },
  { word: "single / return", translation: "einfach / Hin- und Rückfahrt", definition: "one-way / round-trip ticket (BrE)", exampleSentence: "A return to Manchester, please." },
  { word: "pavement", translation: "Bürgersteig (BrE)", definition: "the path beside a road for pedestrians", exampleSentence: "Walk on the pavement, not the road." },
  { word: "to mind the gap", translation: "auf den Spalt achten", definition: "watch for the space between train and platform", exampleSentence: "Mind the gap when boarding." },
  { word: "cheers", translation: "Prost / danke (BrE informal)", definition: "informal way to say thanks or goodbye", exampleSentence: "Cheers, see you tomorrow!" },
  { word: "loo", translation: "Klo (BrE)", definition: "informal British word for toilet", exampleSentence: "Where's the loo?" },
  { word: "lift", translation: "Aufzug (BrE)", definition: "elevator", exampleSentence: "Take the lift to the second floor." },
  { word: "chemist", translation: "Apotheke (BrE)", definition: "pharmacy", exampleSentence: "The chemist is on the corner." },
];

const jobApplication: CuratedWord[] = [
  { word: "vacancy", translation: "freie Stelle", definition: "a job that is available", exampleSentence: "There are two vacancies in the IT department." },
  { word: "to apply", translation: "sich bewerben", definition: "to submit an application for a job", exampleSentence: "I applied for three positions." },
  { word: "applicant", translation: "Bewerber:in", definition: "a person who applies for a job", exampleSentence: "We had over fifty applicants." },
  { word: "shortlist", translation: "engere Auswahl", definition: "a final list of candidates", exampleSentence: "She made it onto the shortlist." },
  { word: "to hire", translation: "einstellen", definition: "to give someone a job", exampleSentence: "They hired three new engineers." },
  { word: "background check", translation: "Hintergrund-Überprüfung", definition: "verifying an applicant's history", exampleSentence: "The offer is subject to a background check." },
  { word: "salary expectation", translation: "Gehaltsvorstellung", definition: "the amount you hope to earn", exampleSentence: "What are your salary expectations?" },
  { word: "perks / benefits", translation: "Zusatzleistungen", definition: "extras beyond salary (insurance, gym, etc.)", exampleSentence: "The job has great benefits." },
  { word: "notice period", translation: "Kündigungsfrist", definition: "the time between resigning and leaving", exampleSentence: "I have a one-month notice period." },
  { word: "remote / hybrid", translation: "remote / hybrid", definition: "working from home / mix of home and office", exampleSentence: "We offer hybrid working — three days in the office." },
  { word: "to negotiate", translation: "verhandeln", definition: "to discuss terms to reach a deal", exampleSentence: "We negotiated a higher starting salary." },
  { word: "onboarding", translation: "Einarbeitung", definition: "the process of integrating a new employee", exampleSentence: "Onboarding takes about two weeks." },
];

const smallTalk: CuratedWord[] = [
  { word: "How's it going?", translation: "Wie läuft's?", definition: "casual greeting / 'how are you'", exampleSentence: "Hey, how's it going?" },
  { word: "Not too bad", translation: "Geht so / nicht schlecht", definition: "casual reply meaning 'fine'", exampleSentence: "— How are you? — Not too bad, thanks." },
  { word: "long time no see", translation: "lang nicht gesehen", definition: "casual greeting after a long absence", exampleSentence: "Hey, long time no see!" },
  { word: "to catch up", translation: "sich austauschen / aufholen", definition: "to talk after a while apart", exampleSentence: "Let's grab a coffee and catch up." },
  { word: "what have you been up to?", translation: "was hast du so gemacht?", definition: "open question about recent life", exampleSentence: "So, what have you been up to lately?" },
  { word: "by the way", translation: "übrigens", definition: "used to add new info casually", exampleSentence: "By the way, did you see the news?" },
  { word: "anyway", translation: "wie auch immer", definition: "transition word; back to the point", exampleSentence: "Anyway, I should get going." },
  { word: "I bet", translation: "wetten / sicher", definition: "expressing strong belief", exampleSentence: "I bet you're tired after that flight." },
  { word: "fair enough", translation: "verstehe / fair", definition: "acknowledging something is reasonable", exampleSentence: "— I can't make it tonight. — Fair enough." },
  { word: "no worries", translation: "kein Problem", definition: "casual 'don't worry about it'", exampleSentence: "— Sorry I'm late! — No worries." },
  { word: "you're kidding", translation: "machst du Witze", definition: "expressing surprise / disbelief", exampleSentence: "You met him in person? You're kidding!" },
  { word: "to grab a bite", translation: "schnell was essen", definition: "casual: to get something to eat", exampleSentence: "Want to grab a bite after work?" },
  { word: "to hang out", translation: "Zeit verbringen / chillen", definition: "to spend casual time together", exampleSentence: "We hung out at the park yesterday." },
];

const techJargon: CuratedWord[] = [
  { word: "to deploy", translation: "deployen / ausrollen", definition: "to release software to production", exampleSentence: "We deployed the new version on Friday." },
  { word: "bug", translation: "Bug / Fehler", definition: "an error in software", exampleSentence: "I found a bug in the checkout flow." },
  { word: "feature", translation: "Funktion", definition: "a piece of capability in a product", exampleSentence: "Dark mode is a popular feature." },
  { word: "rollout", translation: "Einführung", definition: "the gradual release of a feature", exampleSentence: "The rollout starts next Monday." },
  { word: "feedback loop", translation: "Feedback-Schleife", definition: "a cycle where output influences input", exampleSentence: "Short feedback loops speed up learning." },
  { word: "stack", translation: "Tech-Stack", definition: "the set of technologies used", exampleSentence: "Their stack is Next.js + Postgres." },
  { word: "API", translation: "Schnittstelle / API", definition: "a way for software to communicate", exampleSentence: "We expose a REST API for partners." },
  { word: "scalable", translation: "skalierbar", definition: "able to handle growth", exampleSentence: "The architecture is highly scalable." },
  { word: "downtime", translation: "Ausfallzeit", definition: "time when a system isn't working", exampleSentence: "There was an hour of downtime overnight." },
  { word: "to roll back", translation: "zurücksetzen / rollback", definition: "to revert to an earlier version", exampleSentence: "We had to roll back the deploy." },
  { word: "edge case", translation: "Spezialfall / Randfall", definition: "an unusual situation a system must handle", exampleSentence: "Don't forget the edge cases." },
  { word: "MVP", translation: "Minimalprodukt / MVP", definition: "minimum viable product — smallest useful version", exampleSentence: "Ship the MVP first, polish later." },
];

export const TRAVEL_UK_SET: CuratedSet = {
  id: "topic-travel-uk",
  cefrLevel: "A2",
  title: { de: "Reisen in Großbritannien", en: "Travel in the UK" },
  description: {
    de: "15 Wörter und Wendungen, die du im UK garantiert brauchst — Flughafen, Tube, typische Britishisms.",
    en: "15 essential words for travel in the UK — airport, tube, classic Britishisms.",
  },
  words: travelUk,
};

export const JOB_APPLICATION_SET: CuratedSet = {
  id: "topic-job-application",
  cefrLevel: "B2",
  title: { de: "Bewerbungs-Wortschatz", en: "Job application vocabulary" },
  description: {
    de: "12 Wörter rund um Bewerbung, Vorstellungsgespräch, Vertrag — das was du fürs Anschreiben brauchst.",
    en: "12 words for applications, interviews, and contracts — what you need for the cover letter.",
  },
  words: jobApplication,
};

export const SMALL_TALK_SET: CuratedSet = {
  id: "topic-small-talk",
  cefrLevel: "B1",
  title: { de: "Smalltalk-Wendungen", en: "Small-talk phrases" },
  description: {
    de: "13 idiomatische Smalltalk-Wendungen, die Muttersprachler ständig verwenden — perfekt für lockere Konversation.",
    en: "13 idiomatic small-talk phrases natives use all the time — perfect for casual conversation.",
  },
  words: smallTalk,
};

export const TECH_JARGON_SET: CuratedSet = {
  id: "topic-tech-jargon",
  cefrLevel: "B2",
  title: { de: "Tech-Jargon (englischsprachige Teams)", en: "Tech jargon (English-speaking teams)" },
  description: {
    de: "12 Begriffe, die du in jedem englischsprachigen Tech-Team hörst — Stand-ups, PRs, Deploys, MVPs.",
    en: "12 words you'll hear in every English-speaking tech team — stand-ups, PRs, deploys, MVPs.",
  },
  words: techJargon,
};

export const TOPIC_PACKS = [
  TRAVEL_UK_SET,
  JOB_APPLICATION_SET,
  SMALL_TALK_SET,
  TECH_JARGON_SET,
];
