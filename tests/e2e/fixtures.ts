import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../../src/generated/prisma/client";
import { dateKeyInBogota } from "../../src/lib/dates";

export const pendingTitle = "Café de cortesía en la tarde";

function day(offset: number): Date {
  const [year, month, dayOfMonth] = dateKeyInBogota()
    .split("-")
    .map(Number);
  return new Date(Date.UTC(year, month - 1, dayOfMonth + offset));
}

export function ymd(offset: number): string {
  return day(offset).toISOString().slice(0, 10);
}

const restaurants = [
  {
    id: "e2e-cafe",
    name: "Café E2E",
    account: null,
    category: "cafetería",
    neighbourhood: "centro",
    zone: "centro",
    followers: null,
  },
  {
    id: "e2e-parrilla",
    name: "Parrilla E2E",
    account: "parrillae2e",
    category: "parrilla",
    neighbourhood: "las-quintas",
    zone: "norte",
    followers: null,
  },
  {
    id: "e2e-vacio",
    name: "Mercado E2E",
    account: null,
    category: "postres",
    neighbourhood: "suarez",
    zone: "centro",
    followers: null,
  },
];

function offer(id: string, overrides: Record<string, unknown>) {
  return {
    id,
    restaurantId: "e2e-cafe",
    title: "Oferta de prueba",
    description: "Descripción de prueba para el flujo e2e.",
    conditions: "Solo en el local.",
    type: "discount" as const,
    value: "10%",
    validFrom: day(-1),
    validTo: day(20),
    publishedAt: day(-1),
    shortcode: null,
    url: null,
    confidence: 1,
    needsReview: false,
    source: "form" as const,
    moderation: "approved" as const,
    ...overrides,
  };
}

// Dates relative to the day the suite runs: fixed dates go stale, and an e2e that
// fails in four weeks teaches nothing.
const fixtures = [
  offer("e2e-active", {
    title: "Promo activa de café",
    type: "two_for_one",
    value: "2x1",
    url: "https://www.instagram.com/p/e2eactive/",
  }),
  offer("e2e-expiring", {
    title: "Promo por vencer de café",
    validTo: day(2),
    value: "15%",
  }),
  offer("e2e-other", {
    title: "Promo de parrilla",
    restaurantId: "e2e-parrilla",
    value: "20%",
  }),
  offer("e2e-soon", {
    title: "Promo que empieza pronto",
    restaurantId: "e2e-parrilla",
    validFrom: day(2),
    validTo: day(25),
  }),
  offer("e2e-pending", { title: pendingTitle, moderation: "pending" }),
];

async function main(): Promise<void> {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }),
  });

  try {
    await prisma.auditLog.deleteMany();
    await prisma.offer.deleteMany();
    await prisma.restaurant.deleteMany();
    await prisma.rateLimit.deleteMany();
    const seedCityIds = ["tunja", "bogota", "medellin"];
    await prisma.neighbourhood.deleteMany({
      where: { cityId: { notIn: seedCityIds } },
    });
    await prisma.zone.deleteMany({
      where: { cityId: { notIn: seedCityIds } },
    });
    await prisma.city.deleteMany({ where: { id: { notIn: seedCityIds } } });
    await prisma.city.updateMany({ data: { archivedAt: null } });
    await prisma.zone.updateMany({ data: { archivedAt: null } });
    await prisma.neighbourhood.updateMany({ data: { archivedAt: null } });

    for (const restaurant of restaurants) {
      await prisma.restaurant.create({ data: restaurant });
    }

    for (const row of fixtures) {
      await prisma.offer.create({ data: row });
    }

    console.log(`e2e: ${restaurants.length} restaurantes, ${fixtures.length} ofertas`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
