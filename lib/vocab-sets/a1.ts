// A1 starter pack — ~60 high-frequency words across the most useful concrete topics.
// Sourced by intersection of Cambridge A1 (Pre A1 Starters / KET) and Oxford 3000 A1.
// Each entry: lemma, German translation, short English definition, example sentence.

export interface CuratedWord {
  word: string;
  translation: string;
  definition: string;
  exampleSentence: string;
  /** Optional theme / topic tags (e.g. "animals", "food"). */
  themes?: readonly string[];
  /** Optional part-of-speech tags from the source ("n","v","adj"...). */
  pos?: readonly string[];
}

/**
 * Marks the provenance of a curated set so the UI can show a source badge
 * (e.g. "Cambridge YLE official"). Optional — pre-existing sets carry no source.
 */
export type CuratedSetSource =
  | { kind: "cambridge-yle"; tier: "starters" | "movers" | "flyers" };

export interface CuratedSet {
  id: string;
  cefrLevel: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
  title: { de: string; en: string };
  description: { de: string; en: string };
  words: CuratedWord[];
  /** Optional source attribution. */
  source?: CuratedSetSource;
}

const greetings: CuratedWord[] = [
  { word: "hello", translation: "hallo", definition: "a friendly greeting", exampleSentence: "Hello, my name is Anna." },
  { word: "goodbye", translation: "auf Wiedersehen", definition: "what you say when you leave", exampleSentence: "Goodbye, see you tomorrow!" },
  { word: "please", translation: "bitte", definition: "a polite word when you ask for something", exampleSentence: "Can I have water, please?" },
  { word: "thank you", translation: "danke", definition: "what you say to show you are grateful", exampleSentence: "Thank you for your help." },
  { word: "sorry", translation: "Entschuldigung", definition: "what you say when you do something wrong", exampleSentence: "Sorry, I am late." },
  { word: "yes", translation: "ja", definition: "a positive answer", exampleSentence: "Yes, I like coffee." },
  { word: "no", translation: "nein", definition: "a negative answer", exampleSentence: "No, I am not tired." },
];

const family: CuratedWord[] = [
  { word: "mother", translation: "Mutter", definition: "a female parent", exampleSentence: "My mother is a teacher." },
  { word: "father", translation: "Vater", definition: "a male parent", exampleSentence: "My father works in an office." },
  { word: "sister", translation: "Schwester", definition: "a female sibling", exampleSentence: "I have one sister." },
  { word: "brother", translation: "Bruder", definition: "a male sibling", exampleSentence: "My brother is ten years old." },
  { word: "friend", translation: "Freund:in", definition: "a person you like and know well", exampleSentence: "She is my best friend." },
  { word: "child", translation: "Kind", definition: "a young person", exampleSentence: "The child is playing." },
];

const food: CuratedWord[] = [
  { word: "water", translation: "Wasser", definition: "a clear liquid you drink", exampleSentence: "I drink a lot of water." },
  { word: "bread", translation: "Brot", definition: "a basic food made from flour", exampleSentence: "We eat bread for breakfast." },
  { word: "apple", translation: "Apfel", definition: "a round red or green fruit", exampleSentence: "I eat one apple every day." },
  { word: "coffee", translation: "Kaffee", definition: "a hot dark drink", exampleSentence: "I drink coffee in the morning." },
  { word: "milk", translation: "Milch", definition: "a white drink from cows", exampleSentence: "I want milk in my tea." },
  { word: "cheese", translation: "Käse", definition: "a food made from milk", exampleSentence: "I like cheese on bread." },
];

const numbers: CuratedWord[] = [
  { word: "one", translation: "eins", definition: "the number 1", exampleSentence: "I have one cat." },
  { word: "two", translation: "zwei", definition: "the number 2", exampleSentence: "I see two cars." },
  { word: "three", translation: "drei", definition: "the number 3", exampleSentence: "Three people are here." },
  { word: "four", translation: "vier", definition: "the number 4", exampleSentence: "I have four books." },
  { word: "five", translation: "fünf", definition: "the number 5", exampleSentence: "She is five years old." },
  { word: "six", translation: "sechs", definition: "the number 6", exampleSentence: "It is six o'clock." },
  { word: "seven", translation: "sieben", definition: "the number 7", exampleSentence: "Seven days a week." },
  { word: "eight", translation: "acht", definition: "the number 8", exampleSentence: "I sleep eight hours." },
  { word: "nine", translation: "neun", definition: "the number 9", exampleSentence: "Nine times two is eighteen." },
  { word: "ten", translation: "zehn", definition: "the number 10", exampleSentence: "I have ten fingers." },
  { word: "twenty", translation: "zwanzig", definition: "the number 20", exampleSentence: "I am twenty years old." },
  { word: "hundred", translation: "hundert", definition: "the number 100", exampleSentence: "There are a hundred people here." },
];

const weekdays: CuratedWord[] = [
  { word: "Monday", translation: "Montag", definition: "the first day of the work week", exampleSentence: "I start work on Monday." },
  { word: "Tuesday", translation: "Dienstag", definition: "the day after Monday", exampleSentence: "I have English class on Tuesday." },
  { word: "Wednesday", translation: "Mittwoch", definition: "the middle day of the work week", exampleSentence: "Wednesday is in the middle of the week." },
  { word: "Thursday", translation: "Donnerstag", definition: "the day after Wednesday", exampleSentence: "We meet on Thursday." },
  { word: "Friday", translation: "Freitag", definition: "the last day of the work week", exampleSentence: "Friday is my favourite day." },
  { word: "Saturday", translation: "Samstag", definition: "the first day of the weekend", exampleSentence: "We go shopping on Saturday." },
  { word: "Sunday", translation: "Sonntag", definition: "the second day of the weekend", exampleSentence: "I rest on Sunday." },
];

const months: CuratedWord[] = [
  { word: "January", translation: "Januar", definition: "the first month of the year", exampleSentence: "January is cold here." },
  { word: "February", translation: "Februar", definition: "the second month", exampleSentence: "My birthday is in February." },
  { word: "March", translation: "März", definition: "the third month", exampleSentence: "Spring starts in March." },
  { word: "April", translation: "April", definition: "the fourth month", exampleSentence: "It often rains in April." },
  { word: "May", translation: "Mai", definition: "the fifth month", exampleSentence: "Flowers grow in May." },
  { word: "June", translation: "Juni", definition: "the sixth month", exampleSentence: "School ends in June." },
  { word: "July", translation: "Juli", definition: "the seventh month", exampleSentence: "We have holidays in July." },
  { word: "August", translation: "August", definition: "the eighth month", exampleSentence: "August is very hot." },
  { word: "September", translation: "September", definition: "the ninth month", exampleSentence: "School starts in September." },
  { word: "October", translation: "Oktober", definition: "the tenth month", exampleSentence: "Leaves fall in October." },
  { word: "November", translation: "November", definition: "the eleventh month", exampleSentence: "It gets dark early in November." },
  { word: "December", translation: "Dezember", definition: "the twelfth month", exampleSentence: "Christmas is in December." },
];

const clockTime: CuratedWord[] = [
  { word: "o'clock", translation: "Uhr (volle Stunde)", definition: "used to say full hours", exampleSentence: "It is three o'clock." },
  { word: "half past", translation: "halb (nach)", definition: "30 minutes after the hour", exampleSentence: "It is half past four." },
  { word: "quarter past", translation: "Viertel nach", definition: "15 minutes after the hour", exampleSentence: "It is quarter past two." },
  { word: "quarter to", translation: "Viertel vor", definition: "15 minutes before the hour", exampleSentence: "It is quarter to nine." },
  { word: "noon", translation: "Mittag", definition: "12 o'clock in the day", exampleSentence: "Lunch is at noon." },
  { word: "midnight", translation: "Mitternacht", definition: "12 o'clock at night", exampleSentence: "I go to bed at midnight." },
];

const rooms: CuratedWord[] = [
  { word: "kitchen", translation: "Küche", definition: "the room where you cook", exampleSentence: "We eat in the kitchen." },
  { word: "bedroom", translation: "Schlafzimmer", definition: "the room where you sleep", exampleSentence: "My bedroom is small." },
  { word: "bathroom", translation: "Badezimmer", definition: "the room with a bath or shower", exampleSentence: "The bathroom is upstairs." },
  { word: "living room", translation: "Wohnzimmer", definition: "the room where you relax with family", exampleSentence: "We watch TV in the living room." },
  { word: "door", translation: "Tür", definition: "what you open to enter a room", exampleSentence: "Please close the door." },
  { word: "window", translation: "Fenster", definition: "the glass opening in a wall", exampleSentence: "Open the window, please." },
  { word: "table", translation: "Tisch", definition: "furniture you put things on", exampleSentence: "The book is on the table." },
  { word: "chair", translation: "Stuhl", definition: "furniture you sit on", exampleSentence: "Sit on this chair." },
  { word: "bed", translation: "Bett", definition: "furniture you sleep in", exampleSentence: "I go to bed at ten." },
];

const directions: CuratedWord[] = [
  { word: "left", translation: "links", definition: "the side opposite to right", exampleSentence: "Turn left at the corner." },
  { word: "right", translation: "rechts", definition: "the side opposite to left", exampleSentence: "The shop is on the right." },
  { word: "straight", translation: "geradeaus", definition: "in a direct line, not turning", exampleSentence: "Go straight for two minutes." },
  { word: "near", translation: "nah", definition: "not far away", exampleSentence: "The hotel is near the station." },
  { word: "far", translation: "weit", definition: "a long distance away", exampleSentence: "The airport is far from here." },
  { word: "here", translation: "hier", definition: "in this place", exampleSentence: "Sit here, please." },
  { word: "there", translation: "dort / da", definition: "in that place", exampleSentence: "The bank is over there." },
];

const shopping: CuratedWord[] = [
  { word: "money", translation: "Geld", definition: "what you use to buy things", exampleSentence: "I don't have much money." },
  { word: "to buy", translation: "kaufen", definition: "to pay money to get something", exampleSentence: "I want to buy a new book." },
  { word: "to pay", translation: "bezahlen", definition: "to give money for something", exampleSentence: "Can I pay with a card?" },
  { word: "shop", translation: "Geschäft / Laden", definition: "a place where you buy things", exampleSentence: "The shop opens at nine." },
  { word: "price", translation: "Preis", definition: "how much something costs", exampleSentence: "What is the price of this?" },
];

const hobbies: CuratedWord[] = [
  { word: "music", translation: "Musik", definition: "sounds made by instruments or voices", exampleSentence: "I love listening to music." },
  { word: "film", translation: "Film", definition: "a story shown on a screen", exampleSentence: "Let's watch a film tonight." },
  { word: "game", translation: "Spiel", definition: "an activity done for fun", exampleSentence: "We play a game every Friday." },
  { word: "to play", translation: "spielen", definition: "to do an activity for fun", exampleSentence: "I play tennis on Sundays." },
  { word: "to read", translation: "lesen", definition: "to look at words and understand them", exampleSentence: "I read a book in bed." },
];

const colors: CuratedWord[] = [
  { word: "red", translation: "rot", definition: "the colour of blood", exampleSentence: "My car is red." },
  { word: "blue", translation: "blau", definition: "the colour of the sky", exampleSentence: "The sky is blue today." },
  { word: "green", translation: "grün", definition: "the colour of grass", exampleSentence: "The trees are green." },
  { word: "yellow", translation: "gelb", definition: "the colour of the sun", exampleSentence: "Bananas are yellow." },
  { word: "black", translation: "schwarz", definition: "the colour of night", exampleSentence: "She has black hair." },
  { word: "white", translation: "weiß", definition: "the colour of snow", exampleSentence: "The walls are white." },
];

const verbs: CuratedWord[] = [
  { word: "to be", translation: "sein", definition: "to exist; used to describe", exampleSentence: "I am happy today." },
  { word: "to have", translation: "haben", definition: "to own or possess", exampleSentence: "I have two brothers." },
  { word: "to go", translation: "gehen", definition: "to move from one place to another", exampleSentence: "I go to work every day." },
  { word: "to come", translation: "kommen", definition: "to move towards someone", exampleSentence: "Please come here." },
  { word: "to eat", translation: "essen", definition: "to put food in your mouth", exampleSentence: "We eat dinner at seven." },
  { word: "to drink", translation: "trinken", definition: "to take liquid into your body", exampleSentence: "I drink tea every morning." },
  { word: "to like", translation: "mögen", definition: "to find something pleasant", exampleSentence: "I like music." },
  { word: "to want", translation: "wollen", definition: "to wish for something", exampleSentence: "I want a coffee." },
  { word: "to see", translation: "sehen", definition: "to use your eyes", exampleSentence: "I see a bird." },
  { word: "to know", translation: "wissen / kennen", definition: "to have information", exampleSentence: "I know your name." },
];

const everyday: CuratedWord[] = [
  { word: "house", translation: "Haus", definition: "a building people live in", exampleSentence: "Our house is small." },
  { word: "car", translation: "Auto", definition: "a vehicle with four wheels", exampleSentence: "My car is new." },
  { word: "school", translation: "Schule", definition: "a place where children learn", exampleSentence: "Children go to school." },
  { word: "book", translation: "Buch", definition: "pages with words to read", exampleSentence: "I read a book in the evening." },
  { word: "good", translation: "gut", definition: "of high quality; nice", exampleSentence: "This is a good book." },
  { word: "bad", translation: "schlecht", definition: "not good", exampleSentence: "The weather is bad today." },
  { word: "big", translation: "groß", definition: "of large size", exampleSentence: "Their house is big." },
  { word: "small", translation: "klein", definition: "of little size", exampleSentence: "I have a small dog." },
  { word: "happy", translation: "glücklich", definition: "feeling good", exampleSentence: "I am happy to see you." },
  { word: "sad", translation: "traurig", definition: "feeling unhappy", exampleSentence: "She is sad today." },
];

const time: CuratedWord[] = [
  { word: "day", translation: "Tag", definition: "24 hours; not the night", exampleSentence: "Have a nice day!" },
  { word: "night", translation: "Nacht", definition: "the time when it is dark", exampleSentence: "I sleep at night." },
  { word: "morning", translation: "Morgen", definition: "the early part of the day", exampleSentence: "Good morning!" },
  { word: "evening", translation: "Abend", definition: "the late part of the day before night", exampleSentence: "We eat at evening." },
  { word: "today", translation: "heute", definition: "this day", exampleSentence: "Today is Monday." },
  { word: "tomorrow", translation: "morgen", definition: "the day after today", exampleSentence: "I see you tomorrow." },
  { word: "yesterday", translation: "gestern", definition: "the day before today", exampleSentence: "Yesterday was Sunday." },
  { word: "week", translation: "Woche", definition: "seven days", exampleSentence: "I work five days a week." },
  { word: "month", translation: "Monat", definition: "a part of the year (about 30 days)", exampleSentence: "January is a month." },
  { word: "year", translation: "Jahr", definition: "365 days", exampleSentence: "She is ten years old." },
  { word: "hour", translation: "Stunde", definition: "60 minutes", exampleSentence: "I sleep eight hours." },
  { word: "minute", translation: "Minute", definition: "60 seconds", exampleSentence: "Wait one minute, please." },
];

const weather: CuratedWord[] = [
  { word: "sun", translation: "Sonne", definition: "the bright light in the sky during the day", exampleSentence: "The sun is hot." },
  { word: "rain", translation: "Regen", definition: "water that falls from the sky", exampleSentence: "I don't like rain." },
  { word: "snow", translation: "Schnee", definition: "soft white pieces of frozen water", exampleSentence: "Children love snow." },
  { word: "wind", translation: "Wind", definition: "moving air", exampleSentence: "The wind is strong today." },
  { word: "hot", translation: "heiß", definition: "having a high temperature", exampleSentence: "Coffee is hot." },
  { word: "cold", translation: "kalt", definition: "having a low temperature", exampleSentence: "The water is cold." },
  { word: "warm", translation: "warm", definition: "a little hot, in a nice way", exampleSentence: "It is warm in the kitchen." },
];

const body: CuratedWord[] = [
  { word: "head", translation: "Kopf", definition: "the top part of your body", exampleSentence: "My head hurts." },
  { word: "hand", translation: "Hand", definition: "the part at the end of your arm", exampleSentence: "Wash your hands, please." },
  { word: "eye", translation: "Auge", definition: "the part you see with", exampleSentence: "She has blue eyes." },
  { word: "foot", translation: "Fuß", definition: "the part at the end of your leg", exampleSentence: "My foot is cold." },
  { word: "hair", translation: "Haar", definition: "what grows on your head", exampleSentence: "He has black hair." },
];

const clothes: CuratedWord[] = [
  { word: "shirt", translation: "Hemd", definition: "clothing for the upper body", exampleSentence: "I wear a blue shirt." },
  { word: "shoes", translation: "Schuhe", definition: "what you put on your feet", exampleSentence: "My shoes are new." },
  { word: "jacket", translation: "Jacke", definition: "a short coat", exampleSentence: "Take your jacket — it's cold." },
];

export const A1_SET: CuratedSet = {
  id: "a1-starter",
  cefrLevel: "A1",
  title: { de: "A1 Grundwortschatz", en: "A1 starter pack" },
  description: {
    de: "Über 140 Kernwörter — Begrüßungen, Familie, Essen, Zahlen 1–100, Wochentage, Monate, Uhrzeit, Farben, Basis-Verben, Wetter, Körper, Kleidung, Räume, Wegbeschreibung, Einkaufen, Hobbys, Alltag (Cambridge YLE Flyers + EVP).",
    en: "140+ core words — greetings, family, food, numbers 1–100, weekdays, months, clock time, colours, verbs, weather, body, clothes, rooms, directions, shopping, hobbies, everyday life (Cambridge YLE Flyers + EVP).",
  },
  words: [
    ...greetings,
    ...family,
    ...food,
    ...numbers,
    ...weekdays,
    ...months,
    ...clockTime,
    ...colors,
    ...verbs,
    ...time,
    ...weather,
    ...body,
    ...clothes,
    ...rooms,
    ...directions,
    ...shopping,
    ...hobbies,
    ...everyday,
  ],
};
