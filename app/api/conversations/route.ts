import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { isCefrLevel } from "@/lib/cefr";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorized();
  const conversations = await prisma.conversation.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      cefrLevel: true,
      topic: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { messages: true } },
    },
  });
  // Surface a roleplay flag for the UI without exposing the full system prompt.
  const decorated = conversations.map((c) => ({
    ...c,
    isRoleplay: c.topic?.startsWith("roleplay:") ?? false,
    topic: c.topic?.startsWith("roleplay:") ? "roleplay" : c.topic,
  }));
  return Response.json({ conversations: decorated });
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => ({}))) as {
    level?: string;
    topic?: string;
    title?: string;
  };
  const level = body.level && isCefrLevel(body.level) ? body.level : user.cefrLevel;
  const conversation = await prisma.conversation.create({
    data: {
      userId: user.id,
      cefrLevel: level,
      topic: body.topic ?? null,
      title: body.title ?? null,
    },
  });
  return Response.json({ conversation });
}
