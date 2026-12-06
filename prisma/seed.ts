import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { catalogSchema } from "../src/lib/offers/validation";
import { assertSeedable } from "./seed-guard";

// The seed writes the demo catalogue, which is invented on purpose: the real
// business data lives in the database, not in the repository.
const catalogPath = fileURLToPath(
  new URL("../src/data/fixture-catalog.json", import.meta.url),
);

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }),
});

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

async function main(): Promise<void> {
  assertSeedable(process.env.DATABASE_URL);

  const catalog = catalogSchema.parse(
    JSON.parse(readFileSync(catalogPath, "utf8")),
  );

  for (const restaurant of catalog.restaurants) {
    await prisma.restaurant.upsert({
      where: { id: restaurant.id },
      create: restaurant,
      update: restaurant,
    });
  }

  for (const offer of catalog.offers) {
    if (offer.shortcode === null) {
      throw new Error(`fixture offer ${offer.id} has no shortcode`);
    }

    const { id, ...fields } = {
      ...offer,
      validFrom: toDate(offer.validFrom),
      validTo: toDate(offer.validTo),
      publishedAt: toDate(offer.publishedAt),
    };
    const { moderation, ...rest } = fields;

    // Create-only, like the ingest: `npm run stack` reseeds and must not undo a
    // decision made in the panel.
    await prisma.offer.upsert({
      where: { shortcode: offer.shortcode },
      create: { id, ...rest, moderation },
      update: rest,
    });
  }

  const [restaurants, offers] = await Promise.all([
    prisma.restaurant.count(),
    prisma.offer.count(),
  ]);

  console.log(`seed: ${restaurants} restaurantes, ${offers} ofertas`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
