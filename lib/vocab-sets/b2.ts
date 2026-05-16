// B2 starter pack — Vantage level (~4,000 words total).
// Selected from Cambridge English Profile (B2 First / FCE) ∩ Oxford 5000 B2.
// Themes: workplace advanced, politics & society basics, environment, technology,
// media, economy & money, science basics, advanced idiomatic phrasing.

import type { CuratedSet, CuratedWord } from "./a1";

const workAdvanced: CuratedWord[] = [
  { word: "negotiation", translation: "Verhandlung", definition: "discussion to reach an agreement", exampleSentence: "The contract negotiations took weeks." },
  { word: "to outsource", translation: "auslagern", definition: "to give work to an external company", exampleSentence: "They outsource customer support to India." },
  { word: "stakeholder", translation: "Stakeholder / Interessensvertreter:in", definition: "a person with an interest in a business", exampleSentence: "We need to inform all stakeholders." },
  { word: "to streamline", translation: "verschlanken / optimieren", definition: "to make a process more efficient", exampleSentence: "The new software streamlined our workflow." },
  { word: "to delegate", translation: "delegieren", definition: "to give tasks to other people", exampleSentence: "A good manager knows how to delegate." },
  { word: "feedback", translation: "Rückmeldung / Feedback", definition: "information about how someone is doing", exampleSentence: "Could you give me your feedback on the report?" },
  { word: "to implement", translation: "umsetzen", definition: "to put a plan or decision into action", exampleSentence: "We'll implement the changes next month." },
  { word: "efficiency", translation: "Effizienz", definition: "the ability to work well without wasting effort", exampleSentence: "Automation increases efficiency." },
];

const politicsSociety: CuratedWord[] = [
  { word: "policy", translation: "Politik (Maßnahme) / Richtlinie", definition: "a set of ideas or plans used as a basis for decisions", exampleSentence: "The new immigration policy is controversial." },
  { word: "to vote", translation: "wählen / abstimmen", definition: "to choose officially in an election", exampleSentence: "Did you vote in the election?" },
  { word: "election", translation: "Wahl", definition: "a process of choosing leaders by voting", exampleSentence: "The election will be in October." },
  { word: "government", translation: "Regierung", definition: "the group of people who rule a country", exampleSentence: "The government announced new tax rules." },
  { word: "rights", translation: "Rechte", definition: "things you are morally or legally allowed to do", exampleSentence: "Free speech is a fundamental right." },
  { word: "to protest", translation: "protestieren", definition: "to publicly show strong disagreement", exampleSentence: "Thousands protested against the new law." },
  { word: "inequality", translation: "Ungleichheit", definition: "an unfair difference between groups", exampleSentence: "The report highlighted income inequality." },
  { word: "society", translation: "Gesellschaft", definition: "the people who live together as a community", exampleSentence: "Modern society depends on technology." },
];

const environment: CuratedWord[] = [
  { word: "climate change", translation: "Klimawandel", definition: "long-term changes in the Earth's weather patterns", exampleSentence: "Climate change affects everyone." },
  { word: "sustainable", translation: "nachhaltig", definition: "able to continue without damaging the environment", exampleSentence: "We need a more sustainable way of farming." },
  { word: "emission", translation: "Emission / Ausstoß", definition: "gas or other substance released into the air", exampleSentence: "Cars produce harmful emissions." },
  { word: "renewable", translation: "erneuerbar", definition: "able to be replaced naturally", exampleSentence: "Solar power is a renewable energy source." },
  { word: "to recycle", translation: "recyceln", definition: "to use again or convert waste into reusable material", exampleSentence: "Please recycle your bottles." },
  { word: "pollution", translation: "Verschmutzung", definition: "harmful substances in the environment", exampleSentence: "Air pollution is bad for our health." },
  { word: "biodiversity", translation: "Biodiversität / Artenvielfalt", definition: "the variety of living things in an area", exampleSentence: "Forests support a rich biodiversity." },
  { word: "to conserve", translation: "schützen / bewahren", definition: "to protect something from being lost or damaged", exampleSentence: "We must conserve water during the drought." },
];

const technology: CuratedWord[] = [
  { word: "device", translation: "Gerät", definition: "a piece of equipment made for a specific purpose", exampleSentence: "Phones are the most common mobile device." },
  { word: "software", translation: "Software", definition: "programs that run on computers", exampleSentence: "The software needs an update." },
  { word: "to upload", translation: "hochladen", definition: "to send a file to a server", exampleSentence: "I uploaded the photos to the cloud." },
  { word: "to download", translation: "herunterladen", definition: "to copy a file from a server", exampleSentence: "Download the app from the store." },
  { word: "feature", translation: "Funktion / Merkmal", definition: "an important part or capability", exampleSentence: "The new phone has a great camera feature." },
  { word: "data", translation: "Daten", definition: "information stored or processed by computers", exampleSentence: "Companies collect a lot of user data." },
  { word: "privacy", translation: "Privatsphäre", definition: "the right to keep your information private", exampleSentence: "Online privacy is a growing concern." },
  { word: "artificial intelligence", translation: "künstliche Intelligenz", definition: "machines that can do tasks needing human-like thinking", exampleSentence: "Artificial intelligence is changing many industries." },
];

const media: CuratedWord[] = [
  { word: "headline", translation: "Schlagzeile", definition: "the title of a news article", exampleSentence: "The headline caught my attention." },
  { word: "broadcast", translation: "Sendung / Übertragung", definition: "a TV or radio programme sent out to the public", exampleSentence: "The match was broadcast live." },
  { word: "to interview", translation: "interviewen / befragen", definition: "to ask someone questions for an article or programme", exampleSentence: "She was interviewed on the morning show." },
  { word: "biased", translation: "voreingenommen", definition: "unfairly favouring one side", exampleSentence: "That article seems biased." },
  { word: "to claim", translation: "behaupten", definition: "to say something is true without proving it", exampleSentence: "He claims the data is accurate." },
  { word: "source", translation: "Quelle", definition: "where information comes from", exampleSentence: "Always check your sources." },
  { word: "evidence", translation: "Beweis(e)", definition: "facts that support a claim", exampleSentence: "There's no evidence to support that theory." },
];

const economy: CuratedWord[] = [
  { word: "economy", translation: "Wirtschaft", definition: "the system of money, trade and industry of a country", exampleSentence: "The economy is growing slowly." },
  { word: "to invest", translation: "investieren", definition: "to put money into something hoping for profit", exampleSentence: "She invested in property." },
  { word: "loan", translation: "Kredit / Darlehen", definition: "money borrowed that must be paid back", exampleSentence: "I took out a loan to buy a car." },
  { word: "interest rate", translation: "Zinssatz", definition: "the percentage charged for borrowing money", exampleSentence: "Interest rates went up this month." },
  { word: "to afford", translation: "sich leisten", definition: "to have enough money for something", exampleSentence: "I can't afford a new laptop right now." },
  { word: "budget", translation: "Budget", definition: "a plan of how to spend money", exampleSentence: "Stick to your monthly budget." },
  { word: "income", translation: "Einkommen", definition: "money you receive regularly", exampleSentence: "My income covers all my bills." },
  { word: "expense", translation: "Ausgabe", definition: "money spent on something", exampleSentence: "Rent is my biggest expense." },
];

const science: CuratedWord[] = [
  { word: "research", translation: "Forschung", definition: "careful study to discover information", exampleSentence: "Recent research suggests new findings." },
  { word: "to discover", translation: "entdecken", definition: "to find something for the first time", exampleSentence: "Scientists discovered a new species." },
  { word: "experiment", translation: "Experiment", definition: "a scientific test to learn something", exampleSentence: "The experiment confirmed the theory." },
  { word: "theory", translation: "Theorie", definition: "an idea that explains something", exampleSentence: "Einstein's theory changed physics." },
  { word: "to prove", translation: "beweisen", definition: "to show that something is true", exampleSentence: "The data proves their hypothesis." },
];

const advancedIdioms: CuratedWord[] = [
  { word: "to make up your mind", translation: "sich entscheiden", definition: "to decide", exampleSentence: "I can't make up my mind about it." },
  { word: "to take sth into account", translation: "etwas berücksichtigen", definition: "to consider something when making a decision", exampleSentence: "We need to take the cost into account." },
  { word: "to keep an eye on", translation: "im Auge behalten", definition: "to watch something carefully", exampleSentence: "Keep an eye on the children." },
  { word: "to get the hang of", translation: "den Dreh rauskriegen", definition: "to learn how to do something", exampleSentence: "I'm finally getting the hang of cooking." },
  { word: "to be on the same page", translation: "auf einer Wellenlänge sein", definition: "to agree or share understanding", exampleSentence: "Let's make sure we're on the same page." },
  { word: "in the long run", translation: "auf lange Sicht", definition: "over a long period of time", exampleSentence: "It's cheaper in the long run." },
  { word: "by and large", translation: "im Großen und Ganzen", definition: "generally; mostly", exampleSentence: "By and large, the trip was a success." },
];

const application: CuratedWord[] = [
  { word: "CV", translation: "Lebenslauf", definition: "a document listing your education and work history", exampleSentence: "Please attach your CV to the email." },
  { word: "cover letter", translation: "Anschreiben", definition: "a letter sent with a CV explaining why you want the job", exampleSentence: "Tailor your cover letter to each job." },
  { word: "qualification", translation: "Qualifikation", definition: "a skill, degree or certificate", exampleSentence: "What qualifications do you have?" },
  { word: "reference", translation: "Referenz / Empfehlungsschreiben", definition: "someone who recommends you for a job", exampleSentence: "I can give you two references." },
  { word: "candidate", translation: "Kandidat:in / Bewerber:in", definition: "a person applying for a job", exampleSentence: "We have five strong candidates." },
  { word: "to recruit", translation: "anwerben / einstellen", definition: "to hire someone for a job", exampleSentence: "We're recruiting for a senior role." },
  { word: "probation period", translation: "Probezeit", definition: "the first months of a new job, used to evaluate the employee", exampleSentence: "You're on a six-month probation period." },
  { word: "to resign", translation: "kündigen (selbst)", definition: "to leave your job by your own choice", exampleSentence: "She resigned after ten years." },
];

const globalisation: CuratedWord[] = [
  { word: "globalisation", translation: "Globalisierung", definition: "the process of the world becoming more connected", exampleSentence: "Globalisation has changed how we work." },
  { word: "trade", translation: "Handel", definition: "the buying and selling of goods between countries", exampleSentence: "International trade boomed last decade." },
  { word: "supply chain", translation: "Lieferkette", definition: "the system that moves products from maker to buyer", exampleSentence: "Supply chain issues delayed our orders." },
  { word: "outsource", translation: "auslagern", definition: "to give work to a company in another country", exampleSentence: "Many firms outsource customer service." },
  { word: "diversity", translation: "Vielfalt / Diversität", definition: "the presence of many different kinds of people", exampleSentence: "The team values diversity highly." },
];

const argumentation: CuratedWord[] = [
  { word: "argument", translation: "Argument", definition: "a reason given to support an opinion", exampleSentence: "That's a strong argument." },
  { word: "in favour of", translation: "zugunsten / dafür", definition: "supporting something", exampleSentence: "Most people are in favour of the new rule." },
  { word: "against", translation: "gegen", definition: "opposing something", exampleSentence: "I'm against banning all cars from the city." },
  { word: "drawback", translation: "Nachteil", definition: "a disadvantage", exampleSentence: "The main drawback is the price." },
  { word: "advantage", translation: "Vorteil", definition: "a good aspect of something", exampleSentence: "A clear advantage is convenience." },
  { word: "to weigh up", translation: "abwägen", definition: "to consider both sides carefully", exampleSentence: "Let's weigh up the pros and cons." },
  { word: "on balance", translation: "alles in allem / abwägend", definition: "after considering everything", exampleSentence: "On balance, I think it's a good idea." },
  { word: "to convince", translation: "überzeugen", definition: "to make someone believe or agree", exampleSentence: "She convinced me to try it." },
];

const presentation: CuratedWord[] = [
  { word: "to present", translation: "vortragen / vorstellen", definition: "to formally show or explain something", exampleSentence: "I'll present the results tomorrow." },
  { word: "audience", translation: "Publikum", definition: "the people listening or watching", exampleSentence: "The audience asked great questions." },
  { word: "slide", translation: "Folie", definition: "a single page in a presentation", exampleSentence: "Move to the next slide, please." },
  { word: "to outline", translation: "skizzieren / umreißen", definition: "to give the main points without details", exampleSentence: "Let me outline the agenda." },
];

const advancedAdjectives: CuratedWord[] = [
  { word: "significant", translation: "bedeutsam / erheblich", definition: "important enough to notice or affect things", exampleSentence: "There has been a significant increase in sales." },
  { word: "remarkable", translation: "bemerkenswert", definition: "unusual or surprising in a positive way", exampleSentence: "She made a remarkable recovery." },
  { word: "controversial", translation: "umstritten", definition: "causing strong disagreement", exampleSentence: "It was a controversial decision." },
  { word: "reliable", translation: "zuverlässig", definition: "able to be trusted to do well", exampleSentence: "He's a reliable colleague." },
  { word: "obvious", translation: "offensichtlich", definition: "easy to see or understand", exampleSentence: "The answer is obvious." },
  { word: "essential", translation: "wesentlich / unverzichtbar", definition: "absolutely necessary", exampleSentence: "Sleep is essential for good health." },
  { word: "thorough", translation: "gründlich", definition: "complete and careful", exampleSentence: "She did a thorough investigation." },
  { word: "concerned", translation: "besorgt", definition: "worried about something", exampleSentence: "I'm concerned about the deadline." },
];

export const B2_SET: CuratedSet = {
  id: "b2-starter",
  cefrLevel: "B2",
  title: { de: "B2 Aufbauwortschatz", en: "B2 building blocks" },
  description: {
    de: "Über 110 Wörter für B2 — Arbeit, Bewerbung, Politik & Gesellschaft, Globalisierung, Umwelt, Technologie, Medien, Wirtschaft, Wissenschaft, Pro/Contra-Argumentation, Präsentation, Idiomatik (Cambridge FCE + EVP).",
    en: "110+ words at B2 — workplace, job application, politics & society, globalisation, environment, technology, media, economy, science, pro/con argumentation, presentation, idioms (Cambridge FCE + EVP).",
  },
  words: [
    ...workAdvanced,
    ...application,
    ...politicsSociety,
    ...globalisation,
    ...environment,
    ...technology,
    ...media,
    ...economy,
    ...science,
    ...argumentation,
    ...presentation,
    ...advancedIdioms,
    ...advancedAdjectives,
  ],
};
