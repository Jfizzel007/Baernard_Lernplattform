import { prisma } from "@/lib/db/client";

/**
 * Removes every app-side row that belongs to a user, in one transaction.
 *
 * Most children (cards + review logs, conversations + messages, word
 * statuses, saved texts, achievements) cascade from the User row. Exercise
 * and LevelTest only carry a plain `userId` column without a relation, so
 * they — and their attempts, which cascade from them — must be deleted
 * explicitly or they outlive the account.
 */
export async function deleteUserData(userId: string): Promise<void> {
  await prisma.$transaction([
    prisma.exercise.deleteMany({ where: { userId } }),
    prisma.levelTest.deleteMany({ where: { userId } }),
    prisma.user.delete({ where: { id: userId } }),
  ]);
}
