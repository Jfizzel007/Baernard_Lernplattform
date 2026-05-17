import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/reader/text/[id]
 *
 * Returns the saved text plus the user's WordStatus for every distinct
 * lemma in it, so the reader can colour-code each token without N+1 fetches.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await requireUser();
  if (!user) return unauthorized();
  const row = await prisma.savedText.findFirst({
    where: { id, userId: user.id },
  });
  if (!row) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const lemmas = extractLemmas(row.content);
  const statuses = lemmas.length
    ? await prisma.wordStatus.findMany({
        where: { userId: user.id, word: { in: lemmas } },
        select: { word: true, status: true },
      })
    : [];

  // Also include which words already exist as VocabCards (so the reader
  // can show a small "in deck" badge or skip the "save" CTA).
  const existingCards = lemmas.length
    ? await prisma.vocabCard.findMany({
        where: { userId: user.id, word: { in: lemmas } },
        select: { word: true },
      })
    : [];

  return Response.json({
    id: row.id,
    title: row.title,
    content: row.content,
    source: row.source,
    cefrLevel: row.cefrLevel,
    createdAt: row.createdAt.toISOString(),
    wordStatuses: Object.fromEntries(statuses.map((s) => [s.word, s.status])),
    cardWords: existingCards.map((c) => c.word),
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await requireUser();
  if (!user) return unauthorized();
  const result = await prisma.savedText.deleteMany({
    where: { id, userId: user.id },
  });
  if (result.count === 0) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json({ ok: true });
}

/** Extract distinct lowercased word lemmas from a text. */
function extractLemmas(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z']+/g) ?? [];
  return Array.from(new Set(matches));
}
