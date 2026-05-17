"use client";

import { useCallback, useEffect, useRef } from "react";
import { useUserStore } from "@/lib/store";
import type { BlobPlayback } from "./playBlob";

const CACHE_LIMIT = 30;

/**
 * Cached, single-track TTS player. Hits `/api/tts` on cache miss, replays the
 * cached Blob URL on hit, stops any in-flight playback when a new track is
 * requested, and revokes every blob URL on unmount.
 *
 * Replaces ~8 copies of the same fetch → createObjectURL → new Audio pattern
 * scattered across the lesson players.
 *
 * Returns `play(text)` which resolves when playback ends (or fails), and
 * `stop()` to interrupt the current track.
 */
export function useTtsPlayer() {
  const voice = useUserStore((s) => s.ttsVoice);
  const speed = useUserStore((s) => s.ttsSpeed);
  const accent = useUserStore((s) => s.ttsAccent);
  // Cache key is `${voice}::${accent}::${text}` — speed isn't part of the key
  // because cheap to re-apply on the <audio> element, not the synthesis.
  const cacheRef = useRef<Map<string, string>>(new Map());
  const playbackRef = useRef<BlobPlayback | null>(null);

  // Hard cleanup on unmount: revoke every cached URL and stop in-flight audio.
  useEffect(() => {
    const cache = cacheRef.current;
    return () => {
      for (const url of cache.values()) URL.revokeObjectURL(url);
      cache.clear();
      playbackRef.current?.stop();
      playbackRef.current = null;
    };
  }, []);

  const play = useCallback(
    async (text: string): Promise<void> => {
      const key = `${voice}::${accent ?? "us"}::${text}`;
      let url = cacheRef.current.get(key);
      if (!url) {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text, voice, speed, accent }),
        });
        if (!res.ok) throw new Error("TTS failed");
        const blob = await res.blob();
        url = URL.createObjectURL(blob);
        cacheRef.current.set(key, url);
        // LRU cap. Map preserves insertion order — drop the oldest.
        if (cacheRef.current.size > CACHE_LIMIT) {
          const oldestKey = cacheRef.current.keys().next().value;
          if (oldestKey) {
            const oldUrl = cacheRef.current.get(oldestKey);
            if (oldUrl) URL.revokeObjectURL(oldUrl);
            cacheRef.current.delete(oldestKey);
          }
        }
      }

      // The cache owns the URL — never revoke per playback. Stop any previous
      // track first so two `play()` calls don't overlap audio.
      playbackRef.current?.stop();
      const audio = new Audio(url);
      audio.playbackRate = speed;
      let resolveDone: () => void = () => {};
      const done = new Promise<void>((res) => {
        resolveDone = res;
      });
      audio.onended = resolveDone;
      audio.onerror = resolveDone;
      playbackRef.current = {
        stop: () => {
          audio.pause();
          audio.currentTime = 0;
          resolveDone();
        },
        done,
      };
      void audio.play().catch(() => resolveDone());
      return done;
    },
    [voice, speed, accent]
  );

  const stop = useCallback(() => {
    playbackRef.current?.stop();
  }, []);

  return { play, stop };
}
