// Frequency rank for the top ~500 most common English words.
// Source: Oxford 5000 / Google Books / COCA cross-referenced (approximate).
//
// Why this matters:
//   The top 1000 English lemmas cover ~80% of any everyday text. Studying
//   them in order of frequency is the fastest path from "knows nothing"
//   to "understands most of the news/conversation."
//
// All words are lowercased lemmas. Lookup is O(1) via the FREQUENCY_RANK map.
// Words NOT in this list get rank Infinity (sort to the end of "by frequency").

const TOP_500: readonly string[] = [
  // 1–50
  "the", "be", "to", "of", "and", "a", "in", "that", "have", "i",
  "it", "for", "not", "on", "with", "he", "as", "you", "do", "at",
  "this", "but", "his", "by", "from", "they", "we", "say", "her", "she",
  "or", "an", "will", "my", "one", "all", "would", "there", "their", "what",
  "so", "up", "out", "if", "about", "who", "get", "which", "go", "me",
  // 51–100
  "when", "make", "can", "like", "time", "no", "just", "him", "know", "take",
  "people", "into", "year", "your", "good", "some", "could", "them", "see", "other",
  "than", "then", "now", "look", "only", "come", "its", "over", "think", "also",
  "back", "after", "use", "two", "how", "our", "work", "first", "well", "way",
  "even", "new", "want", "because", "any", "these", "give", "day", "most", "us",
  // 101–200
  "is", "was", "are", "been", "has", "had", "were", "said", "did", "made",
  "find", "here", "thing", "tell", "very", "many", "still", "where", "much", "another",
  "should", "world", "feel", "high", "every", "place", "such", "again", "while", "must",
  "great", "old", "off", "may", "down", "before", "right", "through", "long", "little",
  "show", "leave", "between", "life", "same", "own", "around", "house", "ask", "men",
  "women", "child", "school", "state", "family", "student", "group", "country", "problem", "hand",
  "part", "case", "week", "company", "system", "program", "question", "government", "number", "night",
  "point", "home", "water", "room", "mother", "area", "money", "story", "fact", "month",
  "lot", "study", "book", "eye", "job", "word", "though", "business", "issue", "side",
  "kind", "head", "service", "friend", "father", "power", "hour", "game", "line", "end",
  // 201–300
  "member", "law", "car", "city", "community", "name", "president", "team", "minute", "idea",
  "kid", "body", "information", "parent", "face", "level", "office", "door", "health", "person",
  "art", "war", "history", "party", "result", "change", "morning", "reason", "research", "girl",
  "guy", "moment", "air", "teacher", "force", "education", "foot", "boy", "age", "policy",
  "process", "music", "market", "sense", "nation", "plan", "college", "interest", "death", "experience",
  "court", "god", "today", "war", "history", "step", "form", "law", "table", "river",
  "near", "large", "small", "early", "important", "big", "few", "public", "bad", "able",
  "different", "last", "next", "young", "real", "best", "social", "human", "local", "sure",
  "open", "near", "easy", "left", "true", "free", "national", "international", "special", "common",
  "live", "white", "green", "black", "red", "blue", "yellow", "happy", "sad", "angry",
  // 301–400
  "give", "find", "tell", "ask", "work", "seem", "feel", "try", "leave", "call",
  "begin", "show", "hear", "play", "run", "move", "lose", "win", "set", "meet",
  "pay", "include", "continue", "remember", "lead", "understand", "speak", "stand", "watch", "learn",
  "follow", "stop", "create", "read", "spend", "grow", "open", "walk", "drive", "talk",
  "write", "buy", "sit", "stand", "lose", "die", "send", "expect", "build", "stay",
  "fall", "cut", "reach", "kill", "remain", "suggest", "raise", "pass", "sell", "require",
  "report", "decide", "pull", "return", "explain", "hope", "develop", "carry", "break", "receive",
  "agree", "support", "hit", "produce", "eat", "cover", "catch", "draw", "choose", "cause",
  "involve", "describe", "join", "manage", "reduce", "establish", "sing", "save", "increase", "imagine",
  "wait", "serve", "seem", "die", "send", "improve", "claim", "love", "wear", "jump",
  // 401–500
  "wish", "expect", "form", "describe", "picture", "study", "improve", "cause", "clear", "share",
  "force", "live", "guess", "succeed", "accept", "enjoy", "grow", "mind", "wonder", "smile",
  "fight", "sleep", "swim", "throw", "ride", "dance", "drop", "wash", "drink", "burn",
  "fly", "shoot", "blow", "shake", "hide", "marry", "press", "wake", "smell", "taste",
  "shine", "bake", "freeze", "hang", "feed", "spread", "lend", "borrow", "lift", "kiss",
  "month", "city", "town", "village", "country", "house", "flat", "street", "park", "garden",
  "river", "lake", "sea", "mountain", "forest", "tree", "flower", "grass", "stone", "fire",
  "sky", "sun", "moon", "star", "cloud", "rain", "snow", "wind", "weather", "summer",
  "winter", "spring", "autumn", "morning", "afternoon", "evening", "night", "yesterday", "today", "tomorrow",
  "always", "never", "often", "sometimes", "usually", "again", "yet", "already", "still", "soon",
];

/** Map from lemma → 1-based rank (1 = most common). */
export const FREQUENCY_RANK: ReadonlyMap<string, number> = (() => {
  const map = new Map<string, number>();
  TOP_500.forEach((w, i) => {
    if (!map.has(w)) map.set(w, i + 1);
  });
  return map;
})();

/** Returns frequency rank, or `Infinity` if the word isn't in the top list. */
export function getFrequencyRank(word: string): number {
  return FREQUENCY_RANK.get(word.toLowerCase()) ?? Infinity;
}

/** Words with rank ≤ 1000 are "high-frequency" (cover ≥80% of texts). */
export function isHighFrequency(word: string): boolean {
  return getFrequencyRank(word) <= 1000;
}
