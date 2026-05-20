import { prisma } from "@/lib/db/client";
import { requireUser } from "@/lib/auth/requireUser";
import { redirect } from "next/navigation";
import { VocabularyContent, type VocabCardView } from "./VocabularyContent";

export const dynamic = "force-dynamic";

export default async function VocabularyPage() {
  const user = await requireUser();
  if (!user) redirect("/auth/login?next=/vocabulary");
  // 10k cap so the client-side filter (A1/A2/…/B2 chips, search box) operates
  // over the full deck instead of just the first slice by due-date — a 200-
  // card cap made all four post-A1 filter chips read "Keine passenden Karten
  // gefunden" once the user crossed ~1k cards, because the earliest-due 200
  // were all A1.
  const [allCards, dueCount, totalCount] = await Promise.all([
    prisma.vocabCard.findMany({
      where: { userId: user.id },
      orderBy: { nextReviewAt: "asc" },
      take: 10000,
    }),
    prisma.vocabCard.count({
      where: { userId: user.id, nextReviewAt: { lte: new Date() } },
    }),
    prisma.vocabCard.count({ where: { userId: user.id } }),
  ]);

  const cards: VocabCardView[] = allCards.map((c) => ({
    id: c.id,
    word: c.word,
    translation: c.translation,
    definition: c.definition,
    exampleSentence: c.exampleSentence,
    cefrLevel: c.cefrLevel,
    nextReviewAt: c.nextReviewAt.toISOString(),
    imageUrl: c.imageUrl,
    tags: c.tags,
  }));

  return <VocabularyContent cards={cards} dueCount={dueCount} totalCount={totalCount} />;
}
