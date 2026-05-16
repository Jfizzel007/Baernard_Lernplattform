import { prisma, getOrCreateUser } from "@/lib/db/client";
import { VocabularyContent, type VocabCardView } from "./VocabularyContent";

export const dynamic = "force-dynamic";

export default async function VocabularyPage() {
  const user = await getOrCreateUser();
  const [allCards, dueCount, totalCount] = await Promise.all([
    prisma.vocabCard.findMany({
      where: { userId: user.id },
      orderBy: { nextReviewAt: "asc" },
      take: 200,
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
