import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/**
 * Resolve a Supabase auth user to its row in our `User` table. Creates the
 * row on first sight (e.g. first sign-in after registration). The `id`
 * mirrors the Supabase auth user.id (UUID) — we never generate our own.
 *
 * `email` is supplied for first-time creation so we can index by it; existing
 * rows keep their stored email.
 */
export async function getOrCreateUser(userId: string, email?: string | null) {
  return prisma.user.upsert({
    where: { id: userId },
    update: {},
    create: {
      id: userId,
      email: email ?? null,
      name: "Me",
      cefrLevel: "B1",
    },
  });
}
