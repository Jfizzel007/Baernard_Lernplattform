import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { ReaderView } from "@/app/reader/[id]/ReaderView";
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

function renderReader() {
  return render(
    <ToastProvider>
      <ReaderView id="deleted-text" />
    </ToastProvider>
  );
}

// Regression: a 404 { error } body was stored as the reader data and
// statusFor() then crashed on the missing wordStatuses.
describe("ReaderView load errors", () => {
  beforeEach(() => {
    useUserStore.setState({ hydrated: true, language: "de" });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows a not-found state for a deleted text instead of crashing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ error: "Not found" }),
      })
    );
    renderReader();
    expect(await screen.findByText(de.notFound.title)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: de.reader.backToLibrary })).toHaveAttribute(
      "href",
      "/reader"
    );
  });

  it("shows a generic error state when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    renderReader();
    expect(await screen.findByText(de.errors.title)).toBeInTheDocument();
  });
});
