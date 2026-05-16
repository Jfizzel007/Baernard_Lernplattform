export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Lightweight readiness check: does the env have what we need?
 * Used by client components to render helpful empty-states instead of
 * letting AI calls just fail with cryptic "ANTHROPIC_API_KEY not set" errors.
 */
export async function GET() {
  return Response.json(
    {
      anthropic: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
      openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
    },
    { headers: { "cache-control": "private, max-age=30" } }
  );
}
