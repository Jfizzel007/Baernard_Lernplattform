import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { WeaknessTop3 } from "@/components/shared/WeaknessTop3";
import { useUserStore } from "@/lib/store";
import { ToastProvider } from "@/components/ui/toast";

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

function renderWidget() {
  return render(
    <ToastProvider>
      <WeaknessTop3 />
    </ToastProvider>
  );
}

// Regression: the "too few corrections" result was stored as null with
// fetchedAt = 0, so the 6h cache never applied and every Home visit
// re-triggered a paid Claude analysis.
describe("weakness report cache", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        report: { totalMistakes: 2, patterns: [], summary: "" },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    useUserStore.setState({
      hydrated: true,
      language: "de",
      weaknessReport: null,
      weaknessReportFetchedAt: 0,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stamps fetchedAt when storing an empty (null) result", () => {
    useUserStore.getState().setWeaknessReport(null);
    const { weaknessReport, weaknessReportFetchedAt } = useUserStore.getState();
    expect(weaknessReport).toBeNull();
    expect(Date.now() - weaknessReportFetchedAt).toBeLessThan(5_000);
  });

  it("does not re-fetch on the next visit after an empty result", async () => {
    const first = renderWidget();
    await waitFor(() =>
      expect(useUserStore.getState().weaknessReportFetchedAt).toBeGreaterThan(0)
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    first.unmount();

    renderWidget();
    // Let the mount effect run.
    await new Promise((r) => setTimeout(r, 0));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("re-fetches once the cached empty result is stale", async () => {
    useUserStore.setState({ weaknessReportFetchedAt: Date.now() - 7 * 60 * 60 * 1000 });
    renderWidget();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });
});
