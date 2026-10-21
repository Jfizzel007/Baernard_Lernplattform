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
 * Returns `play(text)` which resolves when playback ends (or fails, or is
 * superseded by a newer `play()`/`stop()`), and `stop()` to interrupt the
 * current track.
 */
export function useTtsPlayer() {
  const voice = useUserStore((s) => s.ttsVoice);
  const speed = useUserStore((s) => s.ttsSpeed);
  const accent = useUserStore((s) => s.ttsAccent);
  // Cache key is `${voice}::${accent}::${text}`. Clips are always synthesized
  // at 1× and the user's speed is applied only via `playbackRate` — sending it
  // to /api/tts as well applied it twice (0.75× → ~0.56×), and a cached clip
  // replayed at old×new speed.
  const cacheRef = useRef<Map<string, string>>(new Map());
  const playbackRef = useRef<BlobPlayback | null>(null);
  // Bumped by every play()/stop(). A play() whose fetch resolves after a newer
  // call — or after unmount — bails instead of starting stale audio.
  const requestIdRef = useRef(0);
  const unmountedRef = useRef(false);

  // Hard cleanup on unmount: revoke every cached URL and stop in-flight audio.
  useEffect(() => {
    const cache = cacheRef.current;
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      for (const url of cache.values()) URL.revokeObjectURL(url);
      cache.clear();
      playbackRef.current?.stop();
      playbackRef.current = null;
    };
  }, []);

  const play = useCallback(
    async (text: string): Promise<void> => {
      const requestId = ++requestIdRef.current;
      const isStale = () =>
        unmountedRef.current || requestId !== requestIdRef.current;
      const key = `${voice}::${accent ?? "us"}::${text}`;
      let url = cacheRef.current.get(key);
      if (!url) {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text, voice, speed: 1, accent }),
        });
        if (isStale()) return;
        if (!res.ok) throw new Error("TTS failed");
        const blob = await res.blob();
        if (isStale()) return;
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
      audio.defaultPlaybackRate = speed;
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
    // Also invalidate an in-flight fetch so it can't start audio after the stop.
    requestIdRef.current++;
    playbackRef.current?.stop();
  }, []);

  return { play, stop };
}
