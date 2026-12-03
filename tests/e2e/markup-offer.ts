import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../../src/generated/prisma/client";

const markupTitle = "2x1 </script><b>hack</b>";

// One approved offer whose title carries markup. Kept out of the shared fixture
// because a poisoned title there would change what every other spec counts.
async function main(): Promise<void> {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }),
  });

  try {
    const base = await prisma.offer.findUniqueOrThrow({
      where: { id: "e2e-active" },
    });

    await prisma.offer.create({
      data: {
        ...base,
        id: "e2e-markup",
        shortcode: "e2e-markup",
        title: markupTitle,
      },
    });

    console.log(`e2e: markup offer ready (${markupTitle})`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
