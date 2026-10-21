"use client";

export interface PronunciationResult {
  word: string;
  ipa: string | null;
  audioUrl: string | null;
}

const STORAGE_KEY = "fluentpath-pronounce-cache";
const STORAGE_VERSION = 1;
const MAX_ENTRIES = 2000;

interface CacheShape {
  v: number;
  entries: Record<string, PronunciationResult>;
}

let memoryCache: Map<string, PronunciationResult> | null = null;
const inflight = new Map<string, Promise<PronunciationResult>>();

function loadCache(): Map<string, PronunciationResult> {
  if (memoryCache) return memoryCache;
  memoryCache = new Map();
  if (typeof window === "undefined") return memoryCache;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return memoryCache;
    const parsed = JSON.parse(raw) as CacheShape;
    if (parsed.v !== STORAGE_VERSION) return memoryCache;
    for (const [k, v] of Object.entries(parsed.entries)) {
      memoryCache.set(k, v);
    }
  } catch {
    /* corrupted cache → start fresh */
  }
  return memoryCache;
}

function persist(cache: Map<string, PronunciationResult>) {
  if (typeof window === "undefined") return;
  // Bound the cache so localStorage doesn't grow without limit. We drop the
  // earliest-inserted entries because Map preserves insertion order.
  if (cache.size > MAX_ENTRIES) {
    const overflow = cache.size - MAX_ENTRIES;
    let i = 0;
    for (const key of cache.keys()) {
      if (i++ >= overflow) break;
      cache.delete(key);
    }
  }
  try {
    const payload: CacheShape = {
      v: STORAGE_VERSION,
      entries: Object.fromEntries(cache),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* storage full → next call will retry */
  }
}

/**
 * Returns IPA + native audio URL for an English word, caching aggressively
 * since dictionary data doesn't change. Hits `/api/pronounce` only on a miss.
 * Returns null for both fields when the word can't be resolved.
 */
export function normalizeWord(word: string): string {
  return word.trim().toLowerCase().replace(/^[^\p{L}']+|[^\p{L}']+$/gu, "");
}

export async function fetchPronunciation(
  rawWord: string
): Promise<PronunciationResult> {
  const word = normalizeWord(rawWord);
  if (!word) {
    return { word: "", ipa: null, audioUrl: null };
  }
  const cache = loadCache();
  const cached = cache.get(word);
  if (cached) return cached;

  const existing = inflight.get(word);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const res = await fetch(`/api/pronounce?word=${encodeURIComponent(word)}`);
      if (!res.ok) throw new Error(`pronounce ${res.status}`);
      const data = (await res.json()) as PronunciationResult & { error?: string };
      // The route answers 200 + `error` when the dictionary lookup itself
      // failed (timeout / upstream 5xx). That's a transient miss, not
      // "this word has no pronunciation" — caching it would hide IPA and
      // native audio for this word on this device forever.
      if (data.error) return { word, ipa: data.ipa, audioUrl: data.audioUrl };
      cache.set(word, data);
      persist(cache);
      return data;
    } catch {
      const fallback: PronunciationResult = { word, ipa: null, audioUrl: null };
      // Don't persist failures — let a future call try again.
      return fallback;
    } finally {
      inflight.delete(word);
    }
  })();
  inflight.set(word, promise);
  return promise;
}
