import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { getCuratedSet } from "@/lib/vocab-sets";
import { createNewCard, serializeCard } from "@/lib/srs/scheduler";
import { staggerDueDates, DAILY_NEW_CARD_LIMIT } from "@/lib/srs/dailyLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Vercel Hobby plan defaults to 10s. The 3,410-word B1 set has so far been
// hitting it (cold start + pooler latency + bulk insert > 10s) and Vercel
// kills the function before the response is sent, producing an empty body
// the client can't parse. 60s is the Pro-plan max and gives plenty of
// headroom even on cold starts.
export const maxDuration = 60;

interface ImportBody {
  setId: string;
  /** User's daily-new-card preference; falls back to the server default. */
  dailyLimit?: number;
}

export async function POST(req: NextRequest) {
  const tStart = Date.now();
  try {
    const user = await requireUser();
    if (!user) return unauthorized();
    const tAuth = Date.now();

    let body: ImportBody;
    try {
      body = (await req.json()) as ImportBody;
    } catch {
      return Response.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const set = getCuratedSet(body.setId);
    if (!set) {
      return Response.json({ error: "Unknown vocab set id" }, { status: 404 });
    }

    const now = new Date();
    const perDay =
      typeof body.dailyLimit === "number" &&
      Number.isFinite(body.dailyLimit) &&
      body.dailyLimit >= 1
        ? Math.min(200, Math.max(1, Math.round(body.dailyLimit)))
        : DAILY_NEW_CARD_LIMIT;
    const dueDates = staggerDueDates(set.words.length, now, perDay);

    const rows = set.words.map((w, i) => {
      const card = createNewCard(now);
      return {
        userId: user.id,
        word: w.word.toLowerCase(),
        translation: w.translation,
        definition: w.definition,
        exampleSentence: w.exampleSentence,
        cefrLevel: set.cefrLevel,
        fsrsState: serializeCard(card),
        nextReviewAt: dueDates[i],
      };
    });
    const tRows = Date.now();

    // skipDuplicates leans on the @@unique([userId, word]) constraint instead
    // of the old separate findMany roundtrip — one fewer round trip per
    // import. Postgres silently drops rows whose (userId, word) already
    // exists. The chunk size keeps each INSERT under Postgres' 65,535
    // parameter cap (500 rows × 8 cols = 4,000 params).
    const CHUNK = 500;
    let added = 0;
    for (let i = 0; i < rows.length; i += CHUNK) {
      const chunk = rows.slice(i, i + CHUNK);
      const result = await prisma.vocabCard.createMany({
        data: chunk,
        skipDuplicates: true,
      });
      added += result.count;
    }
    const tInsert = Date.now();

    console.log(
      `[import-set] setId=${body.setId} rows=${rows.length} added=${added} ` +
        `t_auth=${tAuth - tStart}ms t_build=${tRows - tAuth}ms ` +
        `t_insert=${tInsert - tRows}ms t_total=${tInsert - tStart}ms`
    );

    return Response.json({
      added,
      skipped: rows.length - added,
      total: rows.length,
      dailyLimit: perDay,
    });
  } catch (err) {
    // Always return JSON — without this catch, an exception leaves the
    // response body empty and the client errors with "Unexpected end of
    // JSON input" instead of a useful diagnostic.
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[import-set] failed after ${Date.now() - tStart}ms:`, err);
    return Response.json(
      { error: "Import failed", detail: message },
      { status: 500 }
    );
  }
}
