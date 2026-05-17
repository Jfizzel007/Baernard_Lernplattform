import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = ["unknown", "learning", "known", "ignored"] as const;
type Status = (typeof ALLOWED_STATUSES)[number];

interface SetBody {
  word?: string;
  status?: Status;
}

/**
 * PUT /api/reader/word
 *
 * Upsert a word's knowledge status. Used by the reader's per-word popover.
 *   { word: "elephant", status: "known" }
 *
 * Status semantics:
 *   unknown  — default (red highlight in reader)
 *   learning — yellow highlight; in progress, often paired with a vocab card
 *   known    — green highlight; user already knows it
 *   ignored  — muted; proper nouns, names, numbers, technical terms
 */
export async function PUT(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  let body: SetBody;
  try {
    body = (await req.json()) as SetBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const word = body.word?.trim().toLowerCase();
  const status = body.status;
  if (!word) {
    return Response.json({ error: "word is required" }, { status: 400 });
  }
  if (!status || !(ALLOWED_STATUSES as readonly string[]).includes(status)) {
    return Response.json(
      { error: `status must be one of ${ALLOWED_STATUSES.join(", ")}` },
      { status: 400 }
    );
  }
  await prisma.wordStatus.upsert({
    where: { userId_word: { userId: user.id, word } },
    update: { status },
    create: { userId: user.id, word, status },
  });
  return Response.json({ word, status });
}

/**
 * GET /api/reader/word
 *
 * Returns aggregate counts so dashboards can show "X words known, Y learning".
 */
export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorized();
  const rows = await prisma.wordStatus.groupBy({
    by: ["status"],
    where: { userId: user.id },
    _count: { _all: true },
  });
  const counts: Record<Status, number> = {
    unknown: 0,
    learning: 0,
    known: 0,
    ignored: 0,
  };
  for (const r of rows) {
    if ((ALLOWED_STATUSES as readonly string[]).includes(r.status)) {
      counts[r.status as Status] = r._count._all;
    }
  }
  return Response.json({ counts });
}
