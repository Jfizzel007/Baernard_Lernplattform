import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface DictionaryEntry {
  phonetic?: string;
  phonetics?: Array<{ text?: string; audio?: string }>;
}

export interface PronunciationResult {
  word: string;
  ipa: string | null;
  audioUrl: string | null;
}

// How long a DB-cached lookup is considered fresh. Dictionary data doesn't
// really change, but a 30-day TTL lets us recover if dictionaryapi.dev fixes
// a missing audio sample for a word we previously stored without one.
const CACHE_TTL_DAYS = 30;

export async function GET(req: NextRequest) {
  // Defence in depth: middleware already gates /api/*, but this route hits
  // an external API + writes a DB cache, so we don't want it reachable if
  // the public-route whitelist ever changes.
  const user = await requireUser();
  if (!user) return unauthorized();
  // Separate, roomier bucket than the AI routes: the reader fires one lookup
  // per clicked word, but each miss writes a row to the shared cache table.
  const limited = rateLimit(`pronounce:${user.id}`, 120);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);

  const url = new URL(req.url);
  const raw = url.searchParams.get("word")?.trim().toLowerCase();
  if (!raw) {
    return Response.json({ error: "word is required" }, { status: 400 });
  }
  // Strip surrounding punctuation but keep apostrophes inside ("don't").
  const word = raw.replace(/^[^\p{L}']+|[^\p{L}']+$/gu, "");
  if (!word || word.length > 60) {
    return Response.json({ error: "invalid word" }, { status: 400 });
  }

  // 1) DB cache — instant hit if we've looked the word up before.
  const cached = await prisma.pronunciationCache.findUnique({ where: { word } });
  if (cached && isFresh(cached.lookedUpAt)) {
    return Response.json(
      {
        word,
        ipa: cached.ipa,
        audioUrl: cached.audioUrl,
      } satisfies PronunciationResult,
      { headers: { "cache-control": "public, max-age=86400" } }
    );
  }

  // 2) Upstream lookup.
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
      { signal: AbortSignal.timeout(5000) }
    );

    let ipa: string | null = null;
    let audioUrl: string | null = null;
    if (res.status !== 404) {
      if (!res.ok) throw new Error(`Dictionary API ${res.status}`);
      const entries = (await res.json()) as DictionaryEntry[];
      for (const entry of entries) {
        if (!ipa && entry.phonetic) ipa = entry.phonetic;
        for (const p of entry.phonetics ?? []) {
          if (!ipa && p.text) ipa = p.text;
          if (!audioUrl && p.audio) audioUrl = p.audio.startsWith("//") ? `https:${p.audio}` : p.audio;
          if (ipa && audioUrl) break;
        }
        if (ipa && audioUrl) break;
      }
    }

    // Persist (including null results — saves us a retry next time).
    await prisma.pronunciationCache.upsert({
      where: { word },
      create: { word, ipa, audioUrl },
      update: { ipa, audioUrl, lookedUpAt: new Date() },
    });

    return Response.json(
      { word, ipa, audioUrl } satisfies PronunciationResult,
      { headers: { "cache-control": "public, max-age=86400" } }
    );
  } catch (err) {
    // Network/timeout: serve the stale cached row if we have one, otherwise
    // an empty result so the client can move on.
    if (cached) {
      return Response.json(
        {
          word,
          ipa: cached.ipa,
          audioUrl: cached.audioUrl,
        } satisfies PronunciationResult,
        { headers: { "cache-control": "no-store" } }
      );
    }
    console.error("[pronounce] lookup failed", err);
    return Response.json(
      {
        word,
        ipa: null,
        audioUrl: null,
        error: "lookup failed",
      },
      { status: 200, headers: { "cache-control": "no-store" } }
    );
  }
}

function isFresh(lookedUpAt: Date): boolean {
  const ageMs = Date.now() - lookedUpAt.getTime();
  return ageMs < CACHE_TTL_DAYS * 24 * 60 * 60 * 1000;
}
