import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useTtsPlayer } from "@/lib/audio/useTtsPlayer";
import { useUserStore } from "@/lib/store";

/** Minimal HTMLAudioElement stand-in — jsdom can't decode or play audio. */
class FakeAudio {
  static instances: FakeAudio[] = [];
  src: string;
  playbackRate = 1;
  defaultPlaybackRate = 1;
  currentTime = 0;
  paused = true;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(src?: string) {
    this.src = src ?? "";
    FakeAudio.instances.push(this);
  }
  play() {
    this.paused = false;
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
}

function okResponse(): Response {
  return {
    ok: true,
    blob: () => Promise.resolve(new Blob(["mp3"], { type: "audio/mpeg" })),
  } as unknown as Response;
}

function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

const originalCreate = URL.createObjectURL;
const originalRevoke = URL.revokeObjectURL;

describe("useTtsPlayer", () => {
  beforeEach(() => {
    FakeAudio.instances = [];
    useUserStore.setState({ ttsVoice: "nova", ttsSpeed: 0.75, ttsAccent: "us" });
    vi.stubGlobal("Audio", FakeAudio);
    let n = 0;
    URL.createObjectURL = vi.fn(() => `blob:test-${++n}`);
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  });

  it("synthesizes at 1x and applies the user's speed only via playbackRate", async () => {
    const fetchMock = vi.fn((_url: string, _init?: RequestInit) =>
      Promise.resolve(okResponse())
    );
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useTtsPlayer());

    const done = result.current.play("Hello there");
    await vi.waitFor(() => expect(FakeAudio.instances).toHaveLength(1));

    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body)) as { speed: number };
    expect(body.speed).toBe(1);
    expect(FakeAudio.instances[0].playbackRate).toBe(0.75);

    FakeAudio.instances[0].onended?.();
    await done;
  });

  it("doesn't let an older, slower request override a newer play()", async () => {
    const slow = deferred<Response>();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockImplementationOnce(() => slow.promise)
        .mockImplementationOnce(() => Promise.resolve(okResponse()))
    );
    const { result } = renderHook(() => useTtsPlayer());

    const older = result.current.play("first");
    void result.current.play("second");
    await vi.waitFor(() => expect(FakeAudio.instances).toHaveLength(1));

    slow.resolve(okResponse());
    await older; // resolves without starting any audio

    expect(FakeAudio.instances).toHaveLength(1);
    expect(FakeAudio.instances[0].paused).toBe(false);
  });

  it("doesn't start audio when stopped or unmounted mid-fetch", async () => {
    const slowA = deferred<Response>();
    const slowB = deferred<Response>();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockImplementationOnce(() => slowA.promise)
        .mockImplementationOnce(() => slowB.promise)
    );
    const { result, unmount } = renderHook(() => useTtsPlayer());

    const stopped = result.current.play("stopped passage");
    result.current.stop();
    slowA.resolve(okResponse());
    await stopped;

    const leaving = result.current.play("passage");
    unmount();
    slowB.resolve(okResponse());
    await leaving;

    expect(FakeAudio.instances).toHaveLength(0);
  });
});
