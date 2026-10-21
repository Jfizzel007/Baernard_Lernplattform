import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { isCefrLevel } from "@/lib/cefr";
import { apiError } from "@/lib/api/errors";
import {
  LIMITS,
  exceeds,
  isAcceptableImageUrl,
  isAcceptableTags,
  tooLong,
} from "@/lib/api/limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface PatchBody {
  word?: string;
  translation?: string;
  definition?: string;
  exampleSentence?: string;
  cefrLevel?: string;
  imageUrl?: string | null;
  tags?: string[] | null;
}

export async function PATCH(req: NextRequest, ctx: RouteContext) {
  const { id } = await ctx.params;
  const user = await requireUser();
  if (!user) return unauthorized();
  let body: PatchBody;
  try {
    body = (await req.json()) as PatchBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // promptField, not vocabWord: cards saved from a chat correction carry the
  // whole corrected phrase as `word`, and the edit dialog always re-sends it.
  if (exceeds(body.word, LIMITS.promptField)) return tooLong("word", LIMITS.promptField);
  for (const field of ["translation", "definition", "exampleSentence"] as const) {
    if (exceeds(body[field], LIMITS.vocabField)) return tooLong(field, LIMITS.vocabField);
  }
  if (body.imageUrl !== undefined && !isAcceptableImageUrl(body.imageUrl)) {
    return Response.json(
      { error: "imageUrl must be an image data URL or an https URL" },
      { status: 400 }
    );
  }
  if (body.tags !== undefined && !isAcceptableTags(body.tags)) {
    return Response.json(
      { error: `tags must be at most ${LIMITS.tagCount} strings of ${LIMITS.tagLength} characters` },
      { status: 400 }
    );
  }

  const existing = await prisma.vocabCard.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) return Response.json({ error: "Card not found" }, { status: 404 });

  // Only allow updating safe fields. FSRS state and review history stay untouched.
  const data: Record<string, unknown> = {};
  if (typeof body.word === "string" && body.word.trim()) data.word = body.word.trim().toLowerCase();
  if (typeof body.translation === "string") data.translation = body.translation;
  if (typeof body.definition === "string") data.definition = body.definition;
  if (typeof body.exampleSentence === "string") data.exampleSentence = body.exampleSentence;
  if (body.cefrLevel && isCefrLevel(body.cefrLevel)) data.cefrLevel = body.cefrLevel;
  if (body.imageUrl !== undefined) data.imageUrl = body.imageUrl;
  if (body.tags !== undefined) data.tags = body.tags ? JSON.stringify(body.tags) : null;

  if (Object.keys(data).length === 0) {
    return Response.json({ error: "No editable fields provided" }, { status: 400 });
  }

  try {
    const card = await prisma.vocabCard.update({
      where: { id: existing.id },
      data,
    });
    return Response.json({ card });
  } catch (err) {
    return apiError("vocab/[id]", err, "Update failed", 500);
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteContext) {
  const { id } = await ctx.params;
  const user = await requireUser();
  if (!user) return unauthorized();
  const result = await prisma.vocabCard.deleteMany({
    where: { id, userId: user.id },
  });
  if (result.count === 0) {
    return Response.json({ error: "Card not found" }, { status: 404 });
  }
  return Response.json({ ok: true });
}
