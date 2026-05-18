import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Multi-tenant: users are created on first sign-in (Supabase auth.id becomes
  // the User row id). Seeding a fixed singleton would leak data across
  // accounts. This script is left as a no-op for fresh-clone DX.
  console.log("Seed is a no-op now — users are created on first sign-in.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
