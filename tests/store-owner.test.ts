import { describe, it, expect, beforeEach } from "vitest";
import { useUserStore } from "@/lib/store";

describe("store account binding", () => {
  beforeEach(() => {
    useUserStore.getState().clearUserData();
    useUserStore.getState().setTheme("galaxy");
  });

  it("adopts an existing snapshot on the first bind (no data loss on upgrade)", () => {
    useUserStore.getState().setOnboardingDone(true);
    useUserStore.getState().bindOwner("user-a");
    const s = useUserStore.getState();
    expect(s.ownerId).toBe("user-a");
    expect(s.onboardingDone).toBe(true);
  });

  it("gives a different account fresh learning state but keeps device preferences", () => {
    const store = useUserStore.getState();
    store.bindOwner("user-a");
    store.setOnboardingDone(true);
    store.setCefrLevel("C1");
    store.trackGoal("cloze", 7);
    store.setWeaknessReport({ totalMistakes: 3, patterns: [], summary: "A's sentences" });

    useUserStore.getState().bindOwner("user-b");
    const s = useUserStore.getState();
    expect(s.ownerId).toBe("user-b");
    expect(s.onboardingDone).toBe(false);
    expect(s.cefrLevel).toBe("B1");
    expect(s.goalProgress.cloze).toBe(0);
    expect(s.weaknessReport).toBeNull();
    expect(s.theme).toBe("galaxy");
  });

  it("keeps everything when the same account signs in again", () => {
    useUserStore.getState().bindOwner("user-a");
    useUserStore.getState().trackGoal("grammar", 4);
    useUserStore.getState().bindOwner("user-a");
    expect(useUserStore.getState().goalProgress.grammar).toBe(4);
  });

  it("sign-out drops only the cached weakness report", () => {
    useUserStore.getState().bindOwner("user-a");
    useUserStore.getState().trackGoal("grammar", 2);
    useUserStore.getState().setWeaknessReport({ totalMistakes: 1, patterns: [], summary: "x" });
    useUserStore.getState().clearSensitiveCache();
    const s = useUserStore.getState();
    expect(s.weaknessReport).toBeNull();
    expect(s.goalProgress.grammar).toBe(2);
    expect(s.ownerId).toBe("user-a");
  });
});
