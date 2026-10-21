import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";
import { rateLimit, tooManyRequests } from "@/lib/auth/rateLimit";
import { setUserKey } from "@/lib/auth/userKeys";
import { LIMITS } from "@/lib/api/limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SaveKeysBody {
  /** Plain text key, "" to delete, undefined to leave unchanged. */
  anthropic?: string;
  openai?: string;
}

/**
 * Save (or clear) the user's API keys. Each non-empty key is validated with a
 * free auth probe — listing models on both providers (no tokens billed, and
 * no dependency on a specific model id that could be retired). Invalid keys reject with a 400 so the user notices in
 * the UI rather than storing junk that fails later.
 */
export async function POST(req: NextRequest) {
  const user = await requireUser();
  if (!user) return unauthorized();
  const limited = rateLimit(user.id);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);

  let body: SaveKeysBody;
  try {
    body = (await req.json()) as SaveKeysBody;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Reject non-strings and absurd lengths before they reach a provider SDK.
  // Reuses the per-provider codes the Settings page already renders.
  for (const provider of ["anthropic", "openai"] as const) {
    const value = body[provider];
    if (value === undefined) continue;
    if (typeof value !== "string" || value.length > LIMITS.apiKey) {
      return Response.json({ error: `invalid_${provider}_key` }, { status: 400 });
    }
  }

  const results: { anthropic?: "saved" | "cleared"; openai?: "saved" | "cleared" } = {};

  if (body.anthropic !== undefined) {
    if (body.anthropic === "") {
      await setUserKey(user.id, "anthropic", null);
      results.anthropic = "cleared";
    } else {
      const ok = await validateAnthropicKey(body.anthropic);
      if (!ok) {
        return Response.json(
          { error: "invalid_anthropic_key" },
          { status: 400 }
        );
      }
      await setUserKey(user.id, "anthropic", body.anthropic);
      results.anthropic = "saved";
    }
  }

  if (body.openai !== undefined) {
    if (body.openai === "") {
      await setUserKey(user.id, "openai", null);
      results.openai = "cleared";
    } else {
      const ok = await validateOpenaiKey(body.openai);
      if (!ok) {
        return Response.json(
          { error: "invalid_openai_key" },
          { status: 400 }
        );
      }
      await setUserKey(user.id, "openai", body.openai);
      results.openai = "saved";
    }
  }

  return Response.json({ ok: true, ...results });
}

async function validateAnthropicKey(key: string): Promise<boolean> {
  try {
    const client = new Anthropic({ apiKey: key });
    // Listing models is a free auth probe — throws on an invalid key.
    await client.models.list({ limit: 1 });
    return true;
  } catch {
    return false;
  }
}

async function validateOpenaiKey(key: string): Promise<boolean> {
  try {
    const client = new OpenAI({ apiKey: key });
    // Listing models is the cheapest auth probe — no tokens billed.
    await client.models.list();
    return true;
  } catch {
    return false;
  }
}
