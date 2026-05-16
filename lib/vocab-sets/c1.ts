// C1 starter pack — Effective Operational Proficiency (~8,000 words total).
// Selected from Cambridge English Profile (C1 Advanced / CAE) ∩ Oxford 5000 C1.
// Themes: academic vocabulary, nuanced adjectives, register-switching,
// collocations, advanced discourse markers, idiomatic expressions, hedging.

import type { CuratedSet, CuratedWord } from "./a1";

const academic: CuratedWord[] = [
  { word: "to comprise", translation: "umfassen / bestehen aus", definition: "to consist of or include several parts", exampleSentence: "The committee comprises ten members from various departments." },
  { word: "to derive", translation: "ableiten / stammen", definition: "to come or develop from something", exampleSentence: "Many English words derive from Latin." },
  { word: "to undermine", translation: "untergraben", definition: "to weaken something gradually", exampleSentence: "His comments undermined her authority." },
  { word: "to substantiate", translation: "untermauern / belegen", definition: "to provide evidence to support a claim", exampleSentence: "Can you substantiate your accusations?" },
  { word: "to scrutinize", translation: "genau prüfen", definition: "to examine carefully and critically", exampleSentence: "The committee scrutinized every line of the budget." },
  { word: "preliminary", translation: "vorläufig / Vor-", definition: "happening before the main part", exampleSentence: "These are only preliminary findings." },
  { word: "subsequent", translation: "darauffolgend", definition: "happening or coming after something else", exampleSentence: "Subsequent studies confirmed the result." },
  { word: "underlying", translation: "zugrunde liegend", definition: "existing as a hidden or basic cause", exampleSentence: "We need to address the underlying issues." },
  { word: "to attribute", translation: "zuschreiben", definition: "to say something is caused by something else", exampleSentence: "She attributes her success to hard work." },
  { word: "to constitute", translation: "darstellen / bilden", definition: "to be considered as something", exampleSentence: "Such behaviour constitutes a serious offence." },
];

const nuancedAdjectives: CuratedWord[] = [
  { word: "ambiguous", translation: "mehrdeutig / vage", definition: "having more than one possible meaning", exampleSentence: "Her response was deliberately ambiguous." },
  { word: "compelling", translation: "überzeugend / fesselnd", definition: "very interesting or persuasive", exampleSentence: "He made a compelling argument for change." },
  { word: "intricate", translation: "verwickelt / kompliziert", definition: "having many small details and parts", exampleSentence: "The watch has an intricate mechanism." },
  { word: "profound", translation: "tiefgreifend", definition: "very great; showing intelligent thought", exampleSentence: "Her speech had a profound effect on the audience." },
  { word: "subtle", translation: "subtil / fein", definition: "not obvious; delicately complex", exampleSentence: "There's a subtle difference between the two flavours." },
  { word: "inherent", translation: "innewohnend / inhärent", definition: "existing as a natural part of something", exampleSentence: "There are inherent risks in any investment." },
  { word: "feasible", translation: "machbar / durchführbar", definition: "possible to do", exampleSentence: "Is the plan financially feasible?" },
  { word: "redundant", translation: "überflüssig", definition: "not needed because already there", exampleSentence: "Cut any redundant words from the essay." },
  { word: "scarce", translation: "knapp / rar", definition: "in very small amounts; hard to find", exampleSentence: "Fresh water is scarce in the desert." },
  { word: "tentative", translation: "vorläufig / zaghaft", definition: "not certain; provisional", exampleSentence: "We've reached a tentative agreement." },
  { word: "relentless", translation: "unerbittlich / unermüdlich", definition: "continuing without becoming weaker", exampleSentence: "Her relentless effort paid off." },
  { word: "pervasive", translation: "durchdringend / weitverbreitet", definition: "spread throughout something", exampleSentence: "There's a pervasive sense of unease." },
];

const collocations: CuratedWord[] = [
  { word: "to draw a conclusion", translation: "eine Schlussfolgerung ziehen", definition: "to decide what something means based on facts", exampleSentence: "It's too early to draw any conclusions." },
  { word: "to raise concerns", translation: "Bedenken äußern", definition: "to mention worries about something", exampleSentence: "Several members raised concerns about the proposal." },
  { word: "to reach a consensus", translation: "Konsens erzielen", definition: "to come to a general agreement", exampleSentence: "The board reached a consensus on the new policy." },
  { word: "to take a stance", translation: "Position beziehen", definition: "to express a strong opinion publicly", exampleSentence: "He refused to take a stance on the issue." },
  { word: "to bear in mind", translation: "im Hinterkopf behalten", definition: "to remember when making a decision", exampleSentence: "Bear in mind that prices may change." },
  { word: "to pose a threat", translation: "eine Bedrohung darstellen", definition: "to be a possible danger", exampleSentence: "Cyberattacks pose a serious threat to companies." },
  { word: "to play a role", translation: "eine Rolle spielen", definition: "to be a factor in something", exampleSentence: "Diet plays a key role in good health." },
  { word: "to set a precedent", translation: "einen Präzedenzfall schaffen", definition: "to do something that becomes an example for the future", exampleSentence: "This ruling sets a dangerous precedent." },
  { word: "to shed light on", translation: "Licht ins Dunkel bringen", definition: "to provide new information that helps understanding", exampleSentence: "The report sheds light on hidden costs." },
];

const discourseMarkers: CuratedWord[] = [
  { word: "nevertheless", translation: "dennoch / nichtsdestotrotz", definition: "in spite of what was just said", exampleSentence: "It was risky; nevertheless, she went ahead." },
  { word: "consequently", translation: "folglich", definition: "as a result", exampleSentence: "Demand fell; consequently, prices dropped." },
  { word: "furthermore", translation: "darüber hinaus", definition: "in addition; moreover", exampleSentence: "The plan is expensive. Furthermore, it lacks detail." },
  { word: "to that end", translation: "zu diesem Zweck", definition: "in order to achieve that goal", exampleSentence: "We want to expand. To that end, we're hiring more staff." },
  { word: "with that in mind", translation: "vor diesem Hintergrund", definition: "considering what was just said", exampleSentence: "With that in mind, let's revise the plan." },
  { word: "albeit", translation: "wenngleich / obgleich", definition: "although; even though", exampleSentence: "It was a successful trip, albeit a tiring one." },
  { word: "notwithstanding", translation: "trotz / ungeachtet", definition: "despite something", exampleSentence: "Notwithstanding the rain, the event went on." },
  { word: "in light of", translation: "angesichts", definition: "considering; because of", exampleSentence: "In light of recent events, we'll postpone the meeting." },
  { word: "broadly speaking", translation: "im Großen und Ganzen", definition: "generally; in most cases", exampleSentence: "Broadly speaking, the project is on track." },
];

const idioms: CuratedWord[] = [
  { word: "to hit the nail on the head", translation: "den Nagel auf den Kopf treffen", definition: "to describe something exactly right", exampleSentence: "You hit the nail on the head with that comment." },
  { word: "to cut corners", translation: "Abkürzungen nehmen / sparen", definition: "to do something cheaply or quickly, lowering quality", exampleSentence: "Don't cut corners on safety equipment." },
  { word: "to play devil's advocate", translation: "den Advocatus Diaboli spielen", definition: "to argue an opposing view to test ideas", exampleSentence: "Let me play devil's advocate for a moment." },
  { word: "the bottom line", translation: "das Wesentliche / Endergebnis", definition: "the most important point", exampleSentence: "The bottom line is, we need more time." },
  { word: "to take with a grain of salt", translation: "mit Vorsicht genießen", definition: "to be sceptical about something", exampleSentence: "Take his promises with a grain of salt." },
  { word: "to throw in the towel", translation: "das Handtuch werfen", definition: "to give up", exampleSentence: "After months of trying, she threw in the towel." },
  { word: "the elephant in the room", translation: "das offensichtliche Problem, das niemand anspricht", definition: "an obvious problem nobody wants to discuss", exampleSentence: "Let's address the elephant in the room: the budget cuts." },
];

const hedging: CuratedWord[] = [
  { word: "arguably", translation: "wohl / wahrscheinlich", definition: "used to express a personal opinion as if it were widely shared", exampleSentence: "She is arguably the best author of her generation." },
  { word: "to suggest", translation: "andeuten / nahelegen", definition: "to indicate something carefully without claiming certainty", exampleSentence: "The data suggests a positive trend." },
  { word: "to imply", translation: "implizieren / andeuten", definition: "to suggest something indirectly", exampleSentence: "Are you implying that I'm wrong?" },
  { word: "to a certain extent", translation: "in gewissem Maße", definition: "partly true; not completely", exampleSentence: "I agree with you to a certain extent." },
  { word: "to some degree", translation: "in gewissem Grad", definition: "partly", exampleSentence: "His success depends, to some degree, on luck." },
  { word: "ostensibly", translation: "vorgeblich / scheinbar", definition: "as it appears, but possibly not really so", exampleSentence: "She left, ostensibly to call a friend." },
  { word: "presumably", translation: "vermutlich", definition: "probably; based on reasonable guess", exampleSentence: "He's late — presumably stuck in traffic." },
];

const literatureArt: CuratedWord[] = [
  { word: "narrative", translation: "Erzählung / erzählerisch", definition: "a story or way of telling a story", exampleSentence: "The film follows a non-linear narrative." },
  { word: "protagonist", translation: "Hauptfigur", definition: "the main character", exampleSentence: "The protagonist is a retired detective." },
  { word: "metaphor", translation: "Metapher", definition: "a figure of speech comparing two things", exampleSentence: "'Time is money' is a metaphor." },
  { word: "imagery", translation: "Bildsprache", definition: "vivid visual descriptions in writing", exampleSentence: "The poem's imagery is striking." },
  { word: "genre", translation: "Genre", definition: "a category of art or writing", exampleSentence: "Magical realism is her favourite genre." },
  { word: "to portray", translation: "darstellen / porträtieren", definition: "to represent in art or writing", exampleSentence: "The novel portrays rural life vividly." },
  { word: "depiction", translation: "Darstellung", definition: "a description or representation", exampleSentence: "The depiction of war is unflinching." },
  { word: "satire", translation: "Satire", definition: "humour used to criticize", exampleSentence: "His writing is full of biting satire." },
];

const negotiation: CuratedWord[] = [
  { word: "to negotiate", translation: "verhandeln", definition: "to discuss to reach an agreement", exampleSentence: "We negotiated the contract for hours." },
  { word: "concession", translation: "Zugeständnis", definition: "something you give up to reach a deal", exampleSentence: "Both sides made concessions." },
  { word: "leverage", translation: "Druckmittel / Hebel", definition: "advantage that helps you in a negotiation", exampleSentence: "Their experience gives them leverage." },
  { word: "to compromise", translation: "Kompromiss schließen", definition: "to settle by each side giving up something", exampleSentence: "We had to compromise on price." },
  { word: "deadlock", translation: "Pattsituation", definition: "a situation where no progress is possible", exampleSentence: "The talks reached a deadlock." },
  { word: "stakeholder", translation: "Interessensvertreter:in", definition: "someone affected by a decision", exampleSentence: "All stakeholders must be consulted." },
];

const review: CuratedWord[] = [
  { word: "to critique", translation: "kritisieren / Kritik üben", definition: "to evaluate critically", exampleSentence: "She critiqued the proposal point by point." },
  { word: "merit", translation: "Verdienst / Vorzug", definition: "the quality of being good or worthy", exampleSentence: "The plan has considerable merit." },
  { word: "shortcoming", translation: "Mangel / Schwäche", definition: "a weakness or flaw", exampleSentence: "Despite its shortcomings, the book is enjoyable." },
  { word: "to commend", translation: "loben / empfehlen", definition: "to praise formally", exampleSentence: "I commend the team's hard work." },
  { word: "compelling", translation: "überzeugend / fesselnd", definition: "very persuasive or interesting", exampleSentence: "Her case for change is compelling." },
  { word: "lacklustre", translation: "glanzlos / mittelmäßig", definition: "lacking energy or excitement", exampleSentence: "The performance was lacklustre." },
];

const journalism: CuratedWord[] = [
  { word: "op-ed", translation: "Meinungsartikel", definition: "an opinion piece in a newspaper", exampleSentence: "Her op-ed sparked a national debate." },
  { word: "editorial", translation: "Leitartikel", definition: "the official opinion piece of a newspaper", exampleSentence: "The editorial supported the new policy." },
  { word: "feature", translation: "Reportage / Beitrag", definition: "a longer in-depth article", exampleSentence: "He wrote a feature on urban poverty." },
  { word: "scoop", translation: "Exklusivmeldung", definition: "an important news story reported first", exampleSentence: "The reporter got a major scoop." },
  { word: "to corroborate", translation: "bestätigen", definition: "to support a claim with evidence", exampleSentence: "Two sources corroborated the story." },
  { word: "spin", translation: "geschönte Darstellung", definition: "a biased way of presenting information", exampleSentence: "The press release was full of political spin." },
];

const formalRegister: CuratedWord[] = [
  { word: "to commence", translation: "beginnen (formal)", definition: "to begin (formal)", exampleSentence: "The ceremony will commence at noon." },
  { word: "to acquire", translation: "erwerben", definition: "to obtain or get something", exampleSentence: "She acquired the company in 2020." },
  { word: "to facilitate", translation: "ermöglichen / erleichtern", definition: "to make something easier to do", exampleSentence: "The new tool facilitates collaboration." },
  { word: "to stipulate", translation: "festlegen / vorschreiben", definition: "to state a requirement formally", exampleSentence: "The contract stipulates a six-week notice period." },
  { word: "endeavour", translation: "Bestreben / sich bemühen", definition: "an effort or attempt; or, to try hard", exampleSentence: "We endeavour to deliver on time." },
  { word: "to deem", translation: "erachten als", definition: "to consider something as having a certain quality", exampleSentence: "The plan was deemed too risky." },
  { word: "to convey", translation: "vermitteln / übermitteln", definition: "to express a feeling or idea so others understand", exampleSentence: "Her speech conveyed deep emotion." },
];

export const C1_SET: CuratedSet = {
  id: "c1-starter",
  cefrLevel: "C1",
  title: { de: "C1 Aufbauwortschatz", en: "C1 building blocks" },
  description: {
    de: "Über 90 Wörter für C1 — akademisch, nuancierte Adjektive, Kollokationen, Literatur & Kunst, Verhandlung, Rezension/Kritik, journalistische Textsorten, Diskursmarker, Idiome, Hedging, formales Register (EVP + Cambridge CAE).",
    en: "90+ words at C1 — academic, nuanced adjectives, collocations, literature & art, negotiation, review/critique, journalistic genres, discourse markers, idioms, hedging, formal register (EVP + Cambridge CAE).",
  },
  words: [
    ...academic,
    ...nuancedAdjectives,
    ...collocations,
    ...literatureArt,
    ...negotiation,
    ...review,
    ...journalism,
    ...discourseMarkers,
    ...idioms,
    ...hedging,
    ...formalRegister,
  ],
};
