// A2 starter pack — ~80 words covering travel, work, daily routine, opinions, time.
// Selected from the intersection of Cambridge A2 Key (KET) and Oxford 3000 A2 lists.

import type { CuratedSet, CuratedWord } from "./a1";

const travel: CuratedWord[] = [
  { word: "ticket", translation: "Ticket / Fahrkarte", definition: "a small piece of paper that lets you travel or enter", exampleSentence: "I bought a train ticket to Berlin." },
  { word: "airport", translation: "Flughafen", definition: "a place where planes arrive and leave", exampleSentence: "We arrived at the airport early." },
  { word: "hotel", translation: "Hotel", definition: "a building where you can pay to sleep", exampleSentence: "Our hotel was near the beach." },
  { word: "luggage", translation: "Gepäck", definition: "the bags you take when you travel", exampleSentence: "Don't forget your luggage." },
  { word: "passport", translation: "Reisepass", definition: "the official document for foreign travel", exampleSentence: "Show me your passport, please." },
  { word: "to book", translation: "buchen", definition: "to arrange and pay in advance", exampleSentence: "I booked a flight last night." },
  { word: "trip", translation: "Reise / Ausflug", definition: "a short journey", exampleSentence: "We had a great trip to Italy." },
  { word: "to arrive", translation: "ankommen", definition: "to reach a place", exampleSentence: "The bus arrives at six." },
  { word: "to leave", translation: "abreisen / verlassen", definition: "to go away from a place", exampleSentence: "We leave on Friday morning." },
];

const work: CuratedWord[] = [
  { word: "job", translation: "Job / Arbeit", definition: "the work you do for money", exampleSentence: "She has a new job in marketing." },
  { word: "office", translation: "Büro", definition: "a place where people work at desks", exampleSentence: "I work in a small office." },
  { word: "meeting", translation: "Besprechung", definition: "when people come together to talk", exampleSentence: "I have a meeting at 10." },
  { word: "boss", translation: "Chef:in", definition: "the person in charge of the workers", exampleSentence: "My boss is very friendly." },
  { word: "company", translation: "Firma", definition: "a business that makes or sells things", exampleSentence: "She works for a big company." },
  { word: "salary", translation: "Gehalt", definition: "the money you get every month for your job", exampleSentence: "He gets a good salary." },
  { word: "to apply", translation: "sich bewerben", definition: "to ask formally, e.g. for a job", exampleSentence: "I will apply for the job." },
  { word: "to earn", translation: "verdienen", definition: "to get money for working", exampleSentence: "She earns enough to pay her rent." },
  { word: "colleague", translation: "Kolleg:in", definition: "a person you work with", exampleSentence: "My colleagues are very nice." },
];

const daily: CuratedWord[] = [
  { word: "to wake up", translation: "aufwachen", definition: "to stop sleeping", exampleSentence: "I wake up at seven every day." },
  { word: "to get up", translation: "aufstehen", definition: "to leave your bed", exampleSentence: "He gets up at half past seven." },
  { word: "to brush", translation: "putzen / bürsten", definition: "to clean with a brush", exampleSentence: "I brush my teeth twice a day." },
  { word: "breakfast", translation: "Frühstück", definition: "the first meal of the day", exampleSentence: "We have breakfast at 8 a.m." },
  { word: "lunch", translation: "Mittagessen", definition: "the meal in the middle of the day", exampleSentence: "I usually have lunch at work." },
  { word: "dinner", translation: "Abendessen", definition: "the main meal in the evening", exampleSentence: "Dinner is ready!" },
  { word: "weekend", translation: "Wochenende", definition: "Saturday and Sunday", exampleSentence: "What did you do at the weekend?" },
  { word: "to relax", translation: "sich entspannen", definition: "to rest and feel calm", exampleSentence: "I relax with a book on Sundays." },
  { word: "busy", translation: "beschäftigt", definition: "having a lot to do", exampleSentence: "I am busy this afternoon." },
  { word: "tired", translation: "müde", definition: "needing sleep or rest", exampleSentence: "I'm too tired to go out." },
];

const opinions: CuratedWord[] = [
  { word: "to think", translation: "denken", definition: "to use your mind to form an opinion", exampleSentence: "I think this film is great." },
  { word: "to agree", translation: "zustimmen", definition: "to have the same opinion", exampleSentence: "I agree with you." },
  { word: "to disagree", translation: "widersprechen", definition: "to have a different opinion", exampleSentence: "I disagree, that's not true." },
  { word: "interesting", translation: "interessant", definition: "making you want to know more", exampleSentence: "The book was interesting." },
  { word: "boring", translation: "langweilig", definition: "not interesting", exampleSentence: "The film was boring." },
  { word: "important", translation: "wichtig", definition: "having great value or meaning", exampleSentence: "It is important to be on time." },
  { word: "easy", translation: "einfach", definition: "not difficult", exampleSentence: "The test was easy." },
  { word: "difficult", translation: "schwierig", definition: "not easy; hard", exampleSentence: "Learning a new language is difficult." },
  { word: "favourite", translation: "Lieblings...", definition: "the one you like best", exampleSentence: "Pizza is my favourite food." },
];

const grammarUseful: CuratedWord[] = [
  { word: "because", translation: "weil", definition: "for the reason that", exampleSentence: "I'm tired because I worked all day." },
  { word: "but", translation: "aber", definition: "however; on the other hand", exampleSentence: "I like coffee, but not tea." },
  { word: "however", translation: "jedoch / allerdings", definition: "but; in spite of that", exampleSentence: "It is cold; however, the sun is shining." },
  { word: "although", translation: "obwohl", definition: "in spite of the fact that", exampleSentence: "Although it rained, we went out." },
  { word: "since", translation: "seit / da", definition: "from a time in the past until now", exampleSentence: "I have lived here since 2020." },
  { word: "already", translation: "schon / bereits", definition: "before now or before then", exampleSentence: "I have already eaten." },
  { word: "yet", translation: "schon / noch", definition: "until now (in questions/negatives)", exampleSentence: "Have you finished yet?" },
  { word: "ever", translation: "jemals", definition: "at any time", exampleSentence: "Have you ever been to Paris?" },
  { word: "never", translation: "nie / niemals", definition: "not at any time", exampleSentence: "I have never tried sushi." },
  { word: "often", translation: "oft", definition: "many times; frequently", exampleSentence: "We often go to the cinema." },
  { word: "sometimes", translation: "manchmal", definition: "now and then", exampleSentence: "I sometimes work from home." },
  { word: "usually", translation: "normalerweise", definition: "in most cases", exampleSentence: "I usually drink coffee in the morning." },
];

const phrasalVerbs: CuratedWord[] = [
  { word: "to look for", translation: "suchen nach", definition: "to try to find", exampleSentence: "I'm looking for my keys." },
  { word: "to look after", translation: "sich kümmern um", definition: "to take care of", exampleSentence: "She looks after her grandmother." },
  { word: "to give up", translation: "aufgeben", definition: "to stop trying", exampleSentence: "Don't give up — you can do it!" },
  { word: "to find out", translation: "herausfinden", definition: "to learn or discover", exampleSentence: "I want to find out more about it." },
  { word: "to turn on", translation: "anschalten", definition: "to start a machine or light", exampleSentence: "Please turn on the light." },
  { word: "to turn off", translation: "ausschalten", definition: "to stop a machine or light", exampleSentence: "Don't forget to turn off the TV." },
  { word: "to get along", translation: "auskommen mit", definition: "to have a friendly relationship", exampleSentence: "She gets along well with her brother." },
  { word: "to come back", translation: "zurückkommen", definition: "to return", exampleSentence: "I'll come back at six." },
  { word: "to put on", translation: "anziehen", definition: "to dress yourself in clothes", exampleSentence: "Put on your jacket — it's cold." },
  { word: "to take off", translation: "ausziehen / abheben", definition: "to remove clothes; or, of a plane: to leave the ground", exampleSentence: "The plane takes off at six." },
];

const adjectives: CuratedWord[] = [
  { word: "expensive", translation: "teuer", definition: "costing a lot of money", exampleSentence: "That restaurant is expensive." },
  { word: "cheap", translation: "billig / günstig", definition: "not costing much money", exampleSentence: "I bought a cheap ticket." },
  { word: "fast", translation: "schnell", definition: "moving at high speed", exampleSentence: "This train is very fast." },
  { word: "slow", translation: "langsam", definition: "not fast", exampleSentence: "Sorry, my internet is slow." },
  { word: "quiet", translation: "ruhig / leise", definition: "without much noise", exampleSentence: "The library is quiet." },
  { word: "loud", translation: "laut", definition: "making a lot of noise", exampleSentence: "The music is too loud." },
  { word: "clean", translation: "sauber", definition: "free from dirt", exampleSentence: "My room is clean now." },
  { word: "dirty", translation: "schmutzig", definition: "not clean", exampleSentence: "These shoes are dirty." },
  { word: "safe", translation: "sicher", definition: "free from danger", exampleSentence: "This neighbourhood is safe." },
  { word: "dangerous", translation: "gefährlich", definition: "likely to cause harm", exampleSentence: "Smoking is dangerous." },
];

const restaurant: CuratedWord[] = [
  { word: "menu", translation: "Speisekarte", definition: "the list of food a restaurant serves", exampleSentence: "Can I see the menu, please?" },
  { word: "waiter", translation: "Kellner", definition: "the person who serves food in a restaurant", exampleSentence: "The waiter brought our drinks." },
  { word: "to order", translation: "bestellen", definition: "to ask for food or drink", exampleSentence: "I'd like to order a pizza." },
  { word: "bill", translation: "Rechnung", definition: "the paper showing how much you have to pay", exampleSentence: "Could we have the bill, please?" },
  { word: "tip", translation: "Trinkgeld", definition: "extra money you give for good service", exampleSentence: "We left a small tip." },
  { word: "starter", translation: "Vorspeise", definition: "the first small dish of a meal", exampleSentence: "Soup is a common starter." },
  { word: "main course", translation: "Hauptgericht", definition: "the biggest part of the meal", exampleSentence: "I had pasta as the main course." },
  { word: "dessert", translation: "Nachtisch", definition: "something sweet at the end of a meal", exampleSentence: "Would you like dessert?" },
  { word: "vegetarian", translation: "vegetarisch", definition: "not eating meat or fish", exampleSentence: "I am vegetarian." },
];

const sport: CuratedWord[] = [
  { word: "football", translation: "Fußball", definition: "a sport played with a ball and feet", exampleSentence: "We watched a football match." },
  { word: "team", translation: "Mannschaft / Team", definition: "a group of players", exampleSentence: "Which team do you support?" },
  { word: "to win", translation: "gewinnen", definition: "to be the best in a game", exampleSentence: "Our team won 2–1." },
  { word: "to lose", translation: "verlieren", definition: "to not win", exampleSentence: "Sometimes you lose, that's normal." },
  { word: "training", translation: "Training", definition: "practice for a sport", exampleSentence: "Training is on Tuesdays." },
  { word: "fit", translation: "fit", definition: "in good physical condition", exampleSentence: "Running keeps me fit." },
];

const healthBasics: CuratedWord[] = [
  { word: "doctor", translation: "Arzt / Ärztin", definition: "a person trained to treat sick people", exampleSentence: "I need to see a doctor." },
  { word: "sick", translation: "krank", definition: "not feeling well", exampleSentence: "I feel sick this morning." },
  { word: "headache", translation: "Kopfschmerzen", definition: "pain in your head", exampleSentence: "I have a bad headache." },
  { word: "fever", translation: "Fieber", definition: "a high body temperature", exampleSentence: "She has a fever." },
  { word: "to hurt", translation: "wehtun / verletzen", definition: "to cause pain", exampleSentence: "My back hurts." },
];

const phone: CuratedWord[] = [
  { word: "to call", translation: "anrufen", definition: "to phone someone", exampleSentence: "I'll call you tonight." },
  { word: "to ring", translation: "klingeln", definition: "to make a phone sound", exampleSentence: "The phone is ringing." },
  { word: "voicemail", translation: "Mailbox", definition: "a recorded message left on a phone", exampleSentence: "Leave me a voicemail." },
  { word: "to hang up", translation: "auflegen", definition: "to end a phone call", exampleSentence: "Don't hang up — wait a moment." },
];

const email: CuratedWord[] = [
  { word: "Dear", translation: "Lieber / Liebe (Briefanrede)", definition: "common greeting at the start of a letter or email", exampleSentence: "Dear Anna, thank you for your email." },
  { word: "regards", translation: "Grüße (Grußformel)", definition: "polite closing in an email", exampleSentence: "Best regards, Tom" },
  { word: "to attach", translation: "anhängen / beifügen", definition: "to send a file with an email", exampleSentence: "I attached the photo." },
  { word: "subject", translation: "Betreff", definition: "the topic line of an email", exampleSentence: "Please write 'Meeting' in the subject." },
];

const usefulVerbs: CuratedWord[] = [
  { word: "to need", translation: "brauchen", definition: "to require something", exampleSentence: "I need a glass of water." },
  { word: "to try", translation: "versuchen", definition: "to make an effort to do something", exampleSentence: "I'll try to be on time." },
  { word: "to hope", translation: "hoffen", definition: "to want something to happen", exampleSentence: "I hope you feel better soon." },
  { word: "to decide", translation: "entscheiden", definition: "to make a choice", exampleSentence: "We decided to stay home." },
  { word: "to remember", translation: "sich erinnern", definition: "to keep in your mind", exampleSentence: "Do you remember her name?" },
  { word: "to forget", translation: "vergessen", definition: "to fail to remember", exampleSentence: "I forgot my umbrella." },
  { word: "to understand", translation: "verstehen", definition: "to know what something means", exampleSentence: "I don't understand this word." },
  { word: "to ask", translation: "fragen / bitten", definition: "to put a question; to request", exampleSentence: "Can I ask a question?" },
  { word: "to answer", translation: "antworten", definition: "to reply to a question", exampleSentence: "Please answer the phone." },
  { word: "to wait", translation: "warten", definition: "to stay in one place until something happens", exampleSentence: "Wait for me at the door." },
];

export const A2_SET: CuratedSet = {
  id: "a2-starter",
  cefrLevel: "A2",
  title: { de: "A2 Grundwortschatz", en: "A2 starter pack" },
  description: {
    de: "Über 100 Wörter für A2 — Reisen, Arbeit, Alltag, Restaurant, Sport, Gesundheit, Telefon, E-Mail, Meinungen, Konnektoren, Adjektive, Verben, phrasal verbs (Cambridge KET + EVP).",
    en: "100+ words at A2 — travel, work, daily routine, restaurant, sport, health, phone, email, opinions, connectors, adjectives, verbs, phrasal verbs (Cambridge KET + EVP).",
  },
  words: [
    ...travel,
    ...work,
    ...daily,
    ...restaurant,
    ...sport,
    ...healthBasics,
    ...phone,
    ...email,
    ...opinions,
    ...grammarUseful,
    ...adjectives,
    ...usefulVerbs,
    ...phrasalVerbs,
  ],
};
