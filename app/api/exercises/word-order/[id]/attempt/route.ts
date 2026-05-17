import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface AttemptBody {
  /** Per-item user-typed sentences and whether they matched the reference. */
  items: Array<{ user: string; correct: boolean }>;
  /** Overall 0..1 score (correct / total). */
  score: number;
}

/**
 * POST /api/exercises/word-order/[id]/attempt
 *
 * Records the user's word-order round so the exercise shows up in stats /
 * mistake aggregation later. Word-order grading is local (no LLM), so this
 * endpoint just persists the result the client already computed.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await requireUser();
  if (!user) return unauthorized();
  let body: AttemptBody;
  try {
    body = (await req.json()) as AttemptBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!Array.isArray(body.items) || typeof body.score !== "number") {
    return Response.json({ error: "Bad payload" }, { status: 400 });
  }
  const exercise = await prisma.exercise.findFirst({
    where: { id, userId: user.id, type: "word-order" },
    select: { id: true },
  });
  if (!exercise) {
    return Response.json({ error: "Exercise not found" }, { status: 404 });
  }
  await prisma.exerciseAttempt.create({
    data: {
      exerciseId: exercise.id,
      result: JSON.stringify(body),
    },
  });
  return Response.json({ ok: true });
}
