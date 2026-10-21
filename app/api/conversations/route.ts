import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { isCefrLevel } from "@/lib/cefr";
import { LIMITS, exceeds, tooLong } from "@/lib/api/limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;

export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();

  const url = new URL(req.url);
  const takeParam = parseInt(url.searchParams.get("take") ?? "", 10);
  const take = Number.isFinite(takeParam)
    ? Math.min(MAX_PAGE_SIZE, Math.max(1, takeParam))
    : DEFAULT_PAGE_SIZE;
  const cursorParam = url.searchParams.get("cursor"); // ISO timestamp of the last seen updatedAt
  const cursor = cursorParam ? new Date(cursorParam) : null;
  if (cursor && Number.isNaN(cursor.getTime())) {
    return Response.json({ error: "Invalid cursor" }, { status: 400 });
  }

  const conversations = await prisma.conversation.findMany({
    where: {
      userId: user.id,
      ...(cursor ? { updatedAt: { lt: cursor } } : {}),
    },
    orderBy: { updatedAt: "desc" },
    take,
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
  // Return the next cursor only when we likely have more rows to fetch.
  const nextCursor =
    conversations.length === take
      ? conversations[conversations.length - 1].updatedAt.toISOString()
      : null;
  return Response.json({ conversations: decorated, nextCursor });
}

export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const body = (await req.json().catch(() => ({}))) as {
    level?: string;
    topic?: string;
    title?: string;
  };
  if (exceeds(body.topic, LIMITS.conversationTopic)) {
    return tooLong("topic", LIMITS.conversationTopic);
  }
  if (exceeds(body.title, LIMITS.conversationTitle)) {
    return tooLong("title", LIMITS.conversationTitle);
  }
  const level = body.level && isCefrLevel(body.level) ? body.level : user.cefrLevel;
  const conversation = await prisma.conversation.create({
    data: {
      userId: user.id,
      cefrLevel: level,
      topic: typeof body.topic === "string" ? body.topic : null,
      title: typeof body.title === "string" ? body.title : null,
    },
  });
  return Response.json({ conversation });
}
