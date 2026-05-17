import { prisma } from "@/lib/db/client";
import { requireUser, unauthorized } from "@/lib/auth/requireUser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireUser();
  if (!user) return unauthorized();
  const achievements = await prisma.levelAchievement.findMany({
    where: { userId: user.id },
    orderBy: { passedAt: "asc" },
  });
  return Response.json(
    {
      achievements: achievements.map((a) => ({
        cefrLevel: a.cefrLevel,
        score: a.score,
        passedAt: a.passedAt.toISOString(),
      })),
    },
    { headers: { "cache-control": "no-store" } }
  );
}
