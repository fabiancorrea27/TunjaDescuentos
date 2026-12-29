import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";
import { catalogSchema } from "@/lib/offers/validation";

const catalogPath = fileURLToPath(
  new URL("../../src/data/fixture-catalog.json", import.meta.url),
);

export const catalog = catalogSchema.parse(
  JSON.parse(readFileSync(catalogPath, "utf8")),
);

export function testClient(): PrismaClient {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }),
  });
}

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

// Truncating, not rolling back: the code under test writes through the app's own
// client and would not see a transaction opened here.
export async function resetDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.auditLog.deleteMany();
  await prisma.offer.deleteMany();
  await prisma.restaurant.deleteMany();
  await prisma.city.updateMany({ data: { archivedAt: null } });
  await prisma.zone.updateMany({ data: { archivedAt: null } });
  await prisma.neighbourhood.updateMany({ data: { archivedAt: null } });
}

export async function seedCatalog(prisma: PrismaClient): Promise<void> {
  for (const restaurant of catalog.restaurants) {
    await prisma.restaurant.create({ data: restaurant });
  }

  for (const offer of catalog.offers) {
    const { id, validFrom, validTo, publishedAt, shortcode, ...rest } = offer;

    await prisma.offer.create({
      data: {
        id,
        validFrom: toDate(validFrom),
        validTo: toDate(validTo),
        publishedAt: toDate(publishedAt),
        shortcode: shortcode ?? `${id}-shortcode`,
        ...rest,
      },
    });
  }
}
