import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SINGLETON_USER_ID = "me";

async function main() {
  await prisma.user.upsert({
    where: { id: SINGLETON_USER_ID },
    update: {},
    create: {
      id: SINGLETON_USER_ID,
      name: "Me",
      cefrLevel: "B1",
    },
  });
  console.log(`Seeded singleton user: ${SINGLETON_USER_ID}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
