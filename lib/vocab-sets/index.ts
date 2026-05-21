import { A1_SET } from "./a1";
import { A2_SET } from "./a2";
import { B1_SET } from "./b1";
import { B2_SET } from "./b2";
import { C1_SET } from "./c1";
import { C2_SET } from "./c2";
import { B1_AUTO_SET } from "./auto/b1";
import { B2_AUTO_SET } from "./auto/b2";
import { THEMED_SETS } from "./auto/themes";
import { FALSE_FRIENDS_SET } from "./falseFriends";
import { TOPIC_PACKS } from "./topicPacks";
import { CAMBRIDGE_SETS } from "./cambridge";
import type { CuratedSet } from "./a1";

export type { CuratedSet, CuratedWord, CuratedSetSource } from "./a1";

// Display order: Cambridge YLE official sets first (Pre-A1 → A2),
// then our small curated CEFR ladder, then the big auto-generated
// Cambridge/Oxford sets, then the per-theme B1/B2 sub-packs (12
// themes per level — "People & Relationships", "Work & Education"
// etc.), false-friends, topic packs.
const ALL_SETS: CuratedSet[] = [
  ...CAMBRIDGE_SETS,
  A1_SET,
  A2_SET,
  B1_SET,
  B2_SET,
  C1_SET,
  C2_SET,
  B1_AUTO_SET,
  B2_AUTO_SET,
  ...THEMED_SETS,
  FALSE_FRIENDS_SET,
  ...TOPIC_PACKS,
];

export const CURATED_SETS: Record<string, CuratedSet> = Object.fromEntries(
  ALL_SETS.map((s) => [s.id, s])
);

// Ordered: CEFR ladder, then false-friends, then topic packs.
export const CURATED_SET_LIST: CuratedSet[] = ALL_SETS;

export function getCuratedSet(id: string): CuratedSet | null {
  return CURATED_SETS[id] ?? null;
}
