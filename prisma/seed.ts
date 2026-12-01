import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { catalogSchema } from "../src/lib/offers/validation";

const catalogPath = fileURLToPath(
  new URL("../src/data/offers.json", import.meta.url),
);

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }),
});

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function splitId<T extends { id: string }>(
  value: T,
): { id: string; rest: Omit<T, "id"> } {
  const { id, ...rest } = value;
  return { id, rest };
}

async function main(): Promise<void> {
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

    const { id, rest } = splitId({
      ...offer,
      validFrom: toDate(offer.validFrom),
      validTo: toDate(offer.validTo),
      publishedAt: toDate(offer.publishedAt),
    });

    await prisma.offer.upsert({
      where: { shortcode: offer.shortcode },
      create: { id, ...rest },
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
