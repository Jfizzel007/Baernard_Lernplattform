import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { HomeDashboard } from "@/components/shared/HomeDashboard";
import { useUserStore } from "@/lib/store";
import { ToastProvider } from "@/components/ui/toast";

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

function renderHome() {
  return render(
    <ToastProvider>
      <HomeDashboard />
    </ToastProvider>
  );
}

describe("HomeDashboard", () => {
  beforeEach(() => {
    // Reset store between tests so language assertions are deterministic.
    useUserStore.setState({ language: "de", hydrated: true });
  });

  it("renders the German hero by default", () => {
    renderHome();
    expect(
      screen.getByRole("heading", { name: /Englisch lernen/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Unterhaltung starten/i)).toBeInTheDocument();
    for (const label of ["Unterhaltung", "Vokabeln", "Lektionen", "Fortschritt"]) {
      const matches = screen.getAllByText(new RegExp(label, "i"));
      expect(matches.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("switches to English when language is set to 'en'", () => {
    useUserStore.setState({ language: "en", hydrated: true });
    renderHome();
    expect(
      screen.getByRole("heading", { name: /Learn English/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Start a conversation/i)).toBeInTheDocument();
  });
});
