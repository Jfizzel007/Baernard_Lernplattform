import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { AudioOnlyPlayer } from "@/app/audio/AudioOnlyPlayer";
import { ToastProvider } from "@/components/ui/toast";
import { useUserStore } from "@/lib/store";
import de from "@/lib/i18n/de";

// Controllable stand-in for useTtsPlayer with the real contract: play() stays
// pending until the clip "ends" (finishClip) or a newer play()/stop()
// supersedes it. Stable identities, like the real hook's useCallbacks.
const tts = vi.hoisted(() => {
  const played: string[] = [];
  let pending: (() => void) | null = null;
  const settle = () => {
    const resolve = pending;
    pending = null;
    resolve?.();
  };
  const play = (text: string): Promise<void> => {
    settle();
    played.push(text);
    return new Promise<void>((resolve) => {
      pending = resolve;
    });
  };
  return { played, play, stop: settle, finishClip: settle };
});

vi.mock("@/lib/audio/useTtsPlayer", () => ({
  useTtsPlayer: () => ({ play: tts.play, stop: tts.stop }),
}));

const CARDS = [
  { id: "1", word: "apple", translation: "Apfel", exampleSentence: "", cefrLevel: "A1" },
  { id: "2", word: "banana", translation: "Banane", exampleSentence: "", cefrLevel: "A1" },
];

const STAGE_PAUSE = 1500;
const CARD_PAUSE = 2500;

/** Let microtasks run and `ms` of (fake) time pass, inside act(). */
async function advance(ms = 0, endClip = false) {
  await act(async () => {
    if (endClip) tts.finishClip();
    await vi.advanceTimersByTimeAsync(ms);
  });
}

async function renderPlayer() {
  render(
    <ToastProvider>
      <AudioOnlyPlayer />
    </ToastProvider>
  );
  await advance(); // card fetch resolves
}

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("AudioOnlyPlayer playback chain", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    tts.stop();
    tts.played.length = 0;
    useUserStore.setState({ hydrated: true, language: "de", cefrLevel: "B1" });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ json: async () => ({ cards: CARDS }) }))
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("Next mid-word never reads the old card's translation over the new card", async () => {
    await renderPlayer();
    click(de.audioOnly.play);
    await advance();
    click(de.a11y.nextCard);
    await advance();
    expect(tts.played).toEqual(["apple", "banana"]);

    await advance(STAGE_PAUSE, true);
    expect(tts.played).toEqual(["apple", "banana", "Banane"]);
  });

  it("Replay while playing restarts the card instead of starting a second chain", async () => {
    await renderPlayer();
    click(de.audioOnly.play);
    await advance();
    click(de.audioOnly.replayCard);
    await advance();
    expect(tts.played).toEqual(["apple", "apple"]);

    await advance(STAGE_PAUSE, true);
    expect(tts.played).toEqual(["apple", "apple", "Apfel"]);
    await advance(STAGE_PAUSE + CARD_PAUSE, true);
    expect(tts.played).toEqual(["apple", "apple", "Apfel", "banana"]);
  });

  it("rewinds to card 1 and pauses at the end of the queue; Play starts over", async () => {
    await renderPlayer();
    click(de.audioOnly.mode["word-only"]);
    click(de.audioOnly.play);
    await advance();
    await advance(STAGE_PAUSE + CARD_PAUSE, true); // apple → banana
    await advance(STAGE_PAUSE + CARD_PAUSE, true); // banana → end of queue
    expect(tts.played).toEqual(["apple", "banana"]);
    expect(screen.getByText(de.audioOnly.position(1, 2))).toBeInTheDocument();
    expect(screen.getByText(de.audioOnly.paused)).toBeInTheDocument();

    click(de.audioOnly.play);
    await advance();
    expect(tts.played).toEqual(["apple", "banana", "apple"]);
  });
});
