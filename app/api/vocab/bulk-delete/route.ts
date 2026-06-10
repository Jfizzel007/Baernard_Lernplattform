import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// A bulk import might surface a few thousand "kenne ich schon"-style cards
// the user wants to wipe in one go. Give Vercel a sane upper bound so we
// don't get killed at 10s with a half-applied delete.
export const maxDuration = 60;

interface BulkDeleteBody {
  ids: unknown;
}

const MAX_IDS = 5000;

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    if (!user) return unauthorized();

    let body: BulkDeleteBody;
    try {
      body = (await req.json()) as BulkDeleteBody;
    } catch {
      return Response.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    if (!Array.isArray(body.ids)) {
      return Response.json({ error: "ids must be an array" }, { status: 400 });
    }

    const ids = body.ids
      .filter((x): x is string => typeof x === "string" && x.length > 0)
      .slice(0, MAX_IDS);

    if (ids.length === 0) {
      return Response.json({ deleted: 0 });
    }

    // deleteMany is one DELETE statement; the userId scope blocks any
    // attempt to delete another user's rows even if their ID got smuggled
    // into the payload.
    const result = await prisma.vocabCard.deleteMany({
      where: { id: { in: ids }, userId: user.id },
    });

    return Response.json({ deleted: result.count });
  } catch (err) {
    // Log the detail server-side; never echo it (Prisma errors expose
    // column names + constraint IDs).
    console.error("[bulk-delete] failed:", err);
    return Response.json({ error: "Bulk delete failed" }, { status: 500 });
  }
}
