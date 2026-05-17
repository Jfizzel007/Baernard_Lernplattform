"use client";

/**
 * Plays a Blob (typically MP3 from /api/tts) and guarantees the underlying
 * object URL is revoked exactly once — on `ended`, on `error`, on a failed
 * `.play()` promise, or when the caller invokes `stop()` (e.g. from a
 * Component unmount effect).
 *
 * Returns a handle the caller stores in a ref so an unmount in the middle
 * of playback can abort cleanly without leaking. Replaces ~8 copies of the
 * same fetch→createObjectURL→onended-only pattern across the lesson players.
 */
export interface BlobPlayback {
  stop: () => void;
  /** Resolves when playback ends, errors, or is stopped. */
  done: Promise<void>;
}

export function playBlob(blob: Blob): BlobPlayback {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  let cleaned = false;
  let resolveDone: () => void = () => {};
  const done = new Promise<void>((res) => {
    resolveDone = res;
  });
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    URL.revokeObjectURL(url);
    resolveDone();
  };
  audio.onended = cleanup;
  audio.onerror = cleanup;
  void audio.play().catch(cleanup);
  return {
    stop: () => {
      audio.pause();
      audio.currentTime = 0;
      cleanup();
    },
    done,
  };
}
