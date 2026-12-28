import { A1_SET } from "./a1";
import { A2_SET } from "./a2";
import { B1_SET } from "./b1";
import { B2_SET } from "./b2";
import { C1_SET } from "./c1";
import { C2_SET } from "./c2";
import { FALSE_FRIENDS_SET } from "./falseFriends";
import { TOPIC_PACKS } from "./topicPacks";
import type { CuratedSet } from "./a1";

export type { CuratedSet, CuratedWord } from "./a1";

// Display order: CEFR ladder, then false friends, then topic packs.
//
// The deployed app additionally ships large third-party word lists. They are
// not part of this repository; to add your own list, create a CuratedSet and
// register it here.
const ALL_SETS: CuratedSet[] = [
  A1_SET,
  A2_SET,
  B1_SET,
  B2_SET,
  C1_SET,
  C2_SET,
  FALSE_FRIENDS_SET,
  ...TOPIC_PACKS,
];

export const CURATED_SETS: Record<string, CuratedSet> = Object.fromEntries(
  ALL_SETS.map((s) => [s.id, s])
);

export const CURATED_SET_LIST: CuratedSet[] = ALL_SETS;

export function getCuratedSet(id: string): CuratedSet | null {
  return CURATED_SETS[id] ?? null;
}
