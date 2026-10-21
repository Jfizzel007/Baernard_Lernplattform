import { AiOutputError } from "@/lib/ai/messageText";

/**
 * Standardised error response for API route handlers.
 *
 * Why this exists: returning `err.message` straight to the client leaks
 * internal detail. For AI routes the Anthropic/OpenAI SDK can fold a
 * fragment of the user's API key into a 401 error string; for DB routes a
 * Prisma error reveals column names and constraint IDs. Neither should
 * reach the browser (dev-tools, screenshots pasted into support tickets,
 * etc.).
 *
 * Instead: log the full error server-side (visible in Vercel function
 * logs) and hand the client only a stable, non-sensitive fallback string.
 *
 * The fallback strings are intentionally the same English phrases the
 * routes already used in their non-Error branch, so this is a security
 * fix with no new user-facing wording.
 */
export function apiError(
  tag: string,
  err: unknown,
  fallback: string,
  status = 500
): Response {
  console.error(`[${tag}]`, err);
  // A cut-off / refused / empty model answer carries a stable, non-sensitive
  // code (see lib/ai/messageText.ts) — pass it through for diagnostics.
  const code = err instanceof AiOutputError ? err.code : undefined;
  return Response.json(code ? { error: fallback, code } : { error: fallback }, { status });
}
