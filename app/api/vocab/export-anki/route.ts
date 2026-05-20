import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Export the signed-in user's vocab as a TSV file that Anki imports
 * natively (File → Import → "Fields separated by: Tab").
 *
 * Six columns per card:
 *   word | translation | definition | example | level | tags
 *
 * Tab and newline characters inside cells are scrubbed so the row
 * structure stays intact; Anki refuses TSVs with embedded tabs in
 * fields and silently truncates rows with stray newlines.
 *
 * No deck name in the file — the user picks the destination deck in
 * Anki's import dialog. Keeping the format lean means it works with
 * any note type the user chooses there too.
 */
export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorized();

  const cards = await prisma.vocabCard.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    select: {
      word: true,
      translation: true,
      definition: true,
      exampleSentence: true,
      cefrLevel: true,
      tags: true,
    },
  });

  const scrub = (s: string | null | undefined) =>
    (s ?? "").replace(/[\t\r\n]+/g, " ").trim();

  const lines = [
    "# Bärnard vocab export — Anki TSV format",
    "# Columns: word, translation, definition, example, level, tags",
    "# Import via Anki: File → Import → 'Fields separated by: Tab'.",
  ];
  for (const c of cards) {
    let tagStr = "";
    if (c.tags) {
      try {
        const parsed = JSON.parse(c.tags);
        if (Array.isArray(parsed)) tagStr = parsed.map(String).join(" ");
      } catch {
        /* stored shape changed in the past; ignore */
      }
    }
    lines.push(
      [
        scrub(c.word),
        scrub(c.translation),
        scrub(c.definition),
        scrub(c.exampleSentence),
        scrub(c.cefrLevel),
        scrub(tagStr),
      ].join("\t")
    );
  }

  const body = lines.join("\n");

  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/tab-separated-values; charset=utf-8",
      "content-disposition": `attachment; filename="baernard-anki-${new Date()
        .toISOString()
        .slice(0, 10)}.tsv"`,
    },
  });
}
