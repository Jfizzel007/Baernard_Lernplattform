import { describe, it, expect, vi } from "vitest";

const calls: string[] = [];
vi.mock("@/lib/db/client", () => {
  const op = (name: string) => (args: { where: Record<string, unknown> }) => {
    calls.push(`${name}:${JSON.stringify(args.where)}`);
    return name;
  };
  return {
    prisma: {
      exercise: { deleteMany: op("exercise.deleteMany") },
      levelTest: { deleteMany: op("levelTest.deleteMany") },
      user: { delete: op("user.delete") },
      $transaction: vi.fn(async (ops: unknown[]) => ops),
    },
  };
});

import { deleteUserData } from "@/lib/db/deleteUserData";
import { prisma } from "@/lib/db/client";

describe("deleteUserData", () => {
  it("removes the non-cascading Exercise and LevelTest rows with the user, atomically", async () => {
    await deleteUserData("u1");
    expect(calls).toEqual([
      'exercise.deleteMany:{"userId":"u1"}',
      'levelTest.deleteMany:{"userId":"u1"}',
      'user.delete:{"id":"u1"}',
    ]);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });
});
