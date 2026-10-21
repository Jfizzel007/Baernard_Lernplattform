import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, ctx: RouteContext) {
  const { id } = await ctx.params;
  const user = await requireUser();
  if (!user) return unauthorized();
  const conversation = await prisma.conversation.findFirst({
    where: { id, userId: user.id },
    // role desc breaks createdAt ties (older rounds stored both turns with
    // the same timestamp) so a user turn always precedes its reply.
    include: { messages: { orderBy: [{ createdAt: "asc" }, { role: "desc" }] } },
  });
  if (!conversation) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json({ conversation });
}

export async function DELETE(_req: NextRequest, ctx: RouteContext) {
  const { id } = await ctx.params;
  const user = await requireUser();
  if (!user) return unauthorized();
  const result = await prisma.conversation.deleteMany({
    where: { id, userId: user.id },
  });
  if (result.count === 0) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json({ ok: true });
}
