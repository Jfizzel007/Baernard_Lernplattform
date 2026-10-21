import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { VocabularyContent, type VocabCardView } from "@/app/vocabulary/VocabularyContent";
import { useUserStore } from "@/lib/store";
import { ToastProvider } from "@/components/ui/toast";
import de from "@/lib/i18n/de";

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const CARD: VocabCardView = {
  id: "c1",
  word: "apple",
  translation: "Apfel",
  definition: "a round fruit",
  exampleSentence: "I eat an apple.",
  cefrLevel: "A1",
  nextReviewAt: new Date(Date.now() + 86_400_000).toISOString(),
};

function ui(cards: VocabCardView[]) {
  return (
    <ToastProvider>
      <VocabularyContent cards={cards} dueCount={0} totalCount={cards.length} />
    </ToastProvider>
  );
}

// Regression: after the Cambridge import + router.refresh(), the list kept
// showing the empty state because local state was only seeded once.
describe("VocabularyContent server-prop sync", () => {
  beforeEach(() => {
    // B1 hides the Cambridge card; auto-import already done → no fetches.
    useUserStore.setState({
      hydrated: true,
      language: "de",
      cefrLevel: "B1",
      cambridgeAutoImportDone: true,
    });
  });

  it("picks up new cards when the server props change", () => {
    const { rerender } = render(ui([]));
    expect(screen.getByText(de.vocabulary.emptyTitle)).toBeInTheDocument();

    rerender(ui([CARD]));
    expect(screen.queryByText(de.vocabulary.emptyTitle)).not.toBeInTheDocument();
    expect(screen.getByText("apple")).toBeInTheDocument();
  });
});
