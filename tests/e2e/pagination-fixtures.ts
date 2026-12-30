import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../../src/generated/prisma/client";
import { dateKeyInBogota } from "../../src/lib/dates";

function day(offset: number): Date {
  const [year, month, dayOfMonth] = dateKeyInBogota()
    .split("-")
    .map(Number);
  return new Date(Date.UTC(year, month - 1, dayOfMonth + offset));
}

const extraRestaurants = Array.from({ length: 19 }, (_, index) => ({
  id: `e2e-extra-${index + 1}`,
  name: `Extra ${String(index + 1).padStart(2, "0")}`,
  account: null,
  category: "postres",
  neighbourhood: "centro",
  zone: "centro",
  followers: null,
}));

function offer(id: string, overrides: Record<string, unknown>) {
  return {
    id,
    restaurantId: "e2e-cafe",
    title: `Oferta de paginación ${id}`,
    description: "Descripción de prueba para la paginación.",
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

const extraApprovedOffers = Array.from({ length: 11 }, (_, index) =>
  offer(`e2e-page-approved-${index + 1}`, {
    title: `Oferta de paginación ${index + 1}`,
  }),
);

const extraPendingOffers = Array.from({ length: 10 }, (_, index) =>
  offer(`e2e-page-pending-${index + 1}`, {
    title: `Pendiente de paginación ${index + 1}`,
    moderation: "pending",
  }),
);

const auditEntries = Array.from({ length: 51 }, (_, index) => ({
  id: `e2e-audit-${index + 1}`,
  userId: "e2e-audit",
  userEmail: "admin@ofertastunja.test",
  action: "approve" as const,
  entity: "offer" as const,
  entityId: "e2e-active",
  before: { moderation: "pending" },
  after: { moderation: "approved" },
}));

async function main(): Promise<void> {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }),
  });

  try {
    await prisma.restaurant.createMany({ data: extraRestaurants });
    await prisma.offer.createMany({
      data: [...extraApprovedOffers, ...extraPendingOffers],
    });
    await prisma.auditLog.createMany({ data: auditEntries });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
