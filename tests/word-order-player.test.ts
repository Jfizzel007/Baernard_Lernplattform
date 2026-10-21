import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createElement } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { WordOrderPlayer } from "@/app/lessons/WordOrderPlayer";
import { ToastProvider } from "@/components/ui/toast";
import { useUserStore } from "@/lib/store";
import de from "@/lib/i18n/de";

interface TestItem {
  correct: string;
  acceptable?: string[];
  german: string;
  rule: string;
}

function mockExercise(item: TestItem) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        exercise: { id: "ex1", content: { cefrLevel: "B1", topic: "food", items: [item] } },
      }),
    })
  );
}

/** Generates the round, clicks the chips in the given order and presses "check". */
async function arrange(item: TestItem, words: string[]) {
  mockExercise(item);
  render(
    createElement(ToastProvider, null, createElement(WordOrderPlayer, { level: "B1", onBack: () => {} }))
  );
  fireEvent.click(screen.getByRole("button", { name: de.lessons.wordOrder.generate }));
  await screen.findByText(item.german);
  // The chip bank is filled by an effect after the round renders.
  await screen.findByRole("button", { name: words[0] });
  for (const word of words) {
    fireEvent.click(screen.getByRole("button", { name: word }));
  }
  fireEvent.click(screen.getByRole("button", { name: de.lessons.wordOrder.check }));
}

const ADVERB: TestItem = {
  correct: "He doesn't usually eat breakfast.",
  acceptable: ["He doesn't usually eat breakfast.", "He usually doesn't eat breakfast."],
  german: "Er frühstückt normalerweise nicht.",
  rule: "Adverb vor dem Vollverb.",
};

describe("WordOrderPlayer checking", () => {
  beforeEach(() => {
    useUserStore.setState({ hydrated: true, language: "de" });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("accepts an alternative correct order listed in `acceptable`", async () => {
    await arrange(ADVERB, ["He", "usually", "doesn't", "eat", "breakfast."]);
    expect(screen.getByText(de.lessons.wordOrder.correct)).toBeInTheDocument();
  });

  it("rejects a wrong order and shows the main reference as the model answer", async () => {
    await arrange(ADVERB, ["He", "doesn't", "eat", "usually", "breakfast."]);
    expect(screen.getByText(de.lessons.wordOrder.wrong)).toBeInTheDocument();
    expect(screen.getByText(ADVERB.correct)).toBeInTheDocument();
  });

  it("still grades exercises stored without `acceptable` against the reference", async () => {
    const legacy: TestItem = {
      correct: "She always drinks coffee.",
      german: "Sie trinkt immer Kaffee.",
      rule: "Adverb vor dem Vollverb.",
    };
    await arrange(legacy, ["She", "always", "drinks", "coffee."]);
    expect(screen.getByText(de.lessons.wordOrder.correct)).toBeInTheDocument();
  });
});
