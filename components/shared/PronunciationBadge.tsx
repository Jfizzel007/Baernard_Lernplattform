"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Volume2 } from "lucide-react";
import {
  fetchPronunciation,
  normalizeWord,
  type PronunciationResult,
} from "@/lib/pronounce/client";
import { useUserStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface Props {
  word: string;
  /** Auto-load IPA on mount. Default true. Set false to defer until first click. */
  eager?: boolean;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Compact pill showing IPA transcription with a play button that prefers the
 * native-speaker sample from dictionaryapi.dev and falls back to /api/tts when
 * none is available. Designed to live inline next to a headword.
 */
export function PronunciationBadge({
  word,
  eager = true,
  size = "md",
  className,
}: Props) {
  const ttsVoice = useUserStore((s) => s.ttsVoice);
  const ttsSpeed = useUserStore((s) => s.ttsSpeed);
  const ttsAccent = useUserStore((s) => s.ttsAccent);
  const [data, setData] = useState<PronunciationResult | null>(null);
  const [loadingIpa, setLoadingIpa] = useState(false);
  const [playing, setPlaying] = useState(false);
  // Cache the native-audio Blob URL once fetched. TTS fallback URLs are kept
  // separately by voice in `ttsBlobsRef`.
  const nativeBlobRef = useRef<string | null>(null);
  const ttsBlobsRef = useRef<Map<string, string>>(new Map());

  const normalized = normalizeWord(word);
  const cls = size === "sm" ? "text-[10px] gap-1 px-1.5 py-0.5" : "text-xs gap-1.5 px-2 py-0.5";

  useEffect(() => {
    if (!eager || !normalized) return;
    let cancelled = false;
    setLoadingIpa(true);
    fetchPronunciation(normalized)
      .then((r) => {
        if (!cancelled) setData(r);
      })
      .finally(() => {
        if (!cancelled) setLoadingIpa(false);
      });
    return () => {
      cancelled = true;
    };
  }, [eager, normalized]);

  // Revoke any blob URLs the badge created when it unmounts.
  useEffect(() => {
    const ttsBlobs = ttsBlobsRef.current;
    return () => {
      if (nativeBlobRef.current) URL.revokeObjectURL(nativeBlobRef.current);
      for (const url of ttsBlobs.values()) URL.revokeObjectURL(url);
      ttsBlobs.clear();
    };
  }, []);

  const play = async () => {
    if (playing || !normalized) return;
    setPlaying(true);
    try {
      let result = data;
      if (!result) {
        result = await fetchPronunciation(normalized);
        setData(result);
      }

      // 1) Prefer the native sample from dictionaryapi.dev — fetch once, cache the blob.
      // Own try/catch: a failed fetch (network, CSP) or unplayable file must
      // fall through to TTS, not hit the outer catch with nothing played.
      if (result.audioUrl) {
        try {
          if (!nativeBlobRef.current) {
            const res = await fetch(result.audioUrl);
            if (res.ok) {
              const blob = await res.blob();
              nativeBlobRef.current = URL.createObjectURL(blob);
            }
          }
          if (nativeBlobRef.current && (await playAudio(nativeBlobRef.current))) {
            return;
          }
        } catch {
          /* fall through to TTS */
        }
      }

      // 2) Fall back to OpenAI TTS, keyed by voice so accent changes invalidate the cache.
      // Synthesized at 1× — the user's speed is applied via playbackRate at play
      // time, so a speed change needs no re-fetch and is never applied twice.
      const ttsKey = `${ttsVoice}::${ttsAccent ?? "us"}`;
      let ttsUrl = ttsBlobsRef.current.get(ttsKey);
      if (!ttsUrl) {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            text: normalized,
            voice: ttsVoice,
            speed: 1,
            accent: ttsAccent,
          }),
        });
        if (!res.ok) throw new Error("TTS failed");
        const blob = await res.blob();
        ttsUrl = URL.createObjectURL(blob);
        ttsBlobsRef.current.set(ttsKey, ttsUrl);
      }
      await playAudio(ttsUrl, ttsSpeed);
    } catch {
      /* swallow — UI shows no error state for a hint */
    } finally {
      setPlaying(false);
    }
  };

  if (!normalized) return null;

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-muted/60 font-mono text-muted-foreground",
        cls,
        className
      )}
    >
      <button
        type="button"
        onClick={play}
        disabled={playing}
        aria-label={`Play pronunciation of ${normalized}`}
        className="grid h-4 w-4 place-items-center rounded-full text-primary transition-colors hover:bg-primary/10 disabled:opacity-50"
      >
        {playing ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Volume2 className="h-3 w-3" />
        )}
      </button>
      {loadingIpa ? (
        <span className="opacity-50">…</span>
      ) : data?.ipa ? (
        <span>{data.ipa}</span>
      ) : (
        <span className="italic opacity-60">—</span>
      )}
    </span>
  );
}

/** Resolves `true` when the clip played to the end, `false` if it failed. */
function playAudio(src: string, rate = 1): Promise<boolean> {
  return new Promise((resolve) => {
    const audio = new Audio(src);
    audio.defaultPlaybackRate = rate;
    audio.playbackRate = rate;
    audio.onended = () => resolve(true);
    audio.onerror = () => resolve(false);
    void audio.play().catch(() => resolve(false));
  });
}
