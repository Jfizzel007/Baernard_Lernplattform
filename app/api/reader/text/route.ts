import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { isCefrLevel } from "@/lib/cefr";
import { LIMITS, exceeds, tooLong } from "@/lib/api/limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_CONTENT = 50_000; // ~10k words; plenty for an article

interface CreateBody {
  title?: string;
  content?: string;
  source?: string;
  cefrLevel?: string;
}

/** GET — list all saved texts (newest first). */
export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorized();
  const rows = await prisma.savedText.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      source: true,
      cefrLevel: true,
      createdAt: true,
      content: true,
    },
  });
  // Return content length as a quick UI hint (word count).
  const items = rows.map((r) => ({
    id: r.id,
    title: r.title,
    source: r.source,
    cefrLevel: r.cefrLevel,
    createdAt: r.createdAt.toISOString(),
    wordCount: countWords(r.content),
  }));
  return Response.json({ items });
}

/** POST — save a new text. */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  let body: CreateBody;
  try {
    body = (await req.json()) as CreateBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  if (!title || !content) {
    return Response.json({ error: "title and content are required" }, { status: 400 });
  }
  if (content.length > MAX_CONTENT) {
    return Response.json(
      { error: `content exceeds ${MAX_CONTENT} characters` },
      { status: 413 }
    );
  }
  if (exceeds(title, LIMITS.conversationTitle)) return tooLong("title", LIMITS.conversationTitle);
  if (exceeds(body.source, LIMITS.vocabField)) return tooLong("source", LIMITS.vocabField);
  const existingCount = await prisma.savedText.count({ where: { userId: user.id } });
  if (existingCount >= LIMITS.savedTextsPerUser) {
    return Response.json(
      { error: "text_limit_reached", limit: LIMITS.savedTextsPerUser },
      { status: 409 }
    );
  }
  const row = await prisma.savedText.create({
    data: {
      userId: user.id,
      title,
      content,
      source: typeof body.source === "string" ? body.source.trim() || null : null,
      cefrLevel: isCefrLevel(body.cefrLevel) ? body.cefrLevel : null,
    },
    select: { id: true },
  });
  return Response.json({ id: row.id }, { status: 201 });
}

function countWords(text: string): number {
  return (text.match(/[\p{L}']+/gu) ?? []).length;
}
