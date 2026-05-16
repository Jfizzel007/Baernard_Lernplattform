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

export const SINGLETON_USER_ID = "me";

export async function getOrCreateUser() {
  return prisma.user.upsert({
    where: { id: SINGLETON_USER_ID },
    update: {},
    create: { id: SINGLETON_USER_ID, name: "Me", cefrLevel: "B1" },
  });
}
