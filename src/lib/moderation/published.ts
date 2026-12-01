import { prisma } from "@/lib/db";

export type PublishedOffer = {
  id: string;
  title: string;
  description: string;
  conditions: string;
  value: string;
  restaurantName: string;
  validFrom: string;
  validTo: string;
};

export type EditableOffer = PublishedOffer & {
  moderation: string;
};

function toDay(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export async function getPublishedOffers(): Promise<PublishedOffer[]> {
  const rows = await prisma.offer.findMany({
    where: { moderation: "approved" },
    include: { restaurant: { select: { name: true } } },
    orderBy: [{ validTo: "asc" }, { id: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    restaurantName: row.restaurant.name,
    description: row.description,
    conditions: row.conditions,
    value: row.value,
    validFrom: toDay(row.validFrom),
    validTo: toDay(row.validTo),
  }));
}

export async function getOfferForEdit(
  id: string,
): Promise<EditableOffer | null> {
  const row = await prisma.offer.findUnique({
    where: { id },
    include: { restaurant: { select: { name: true } } },
  });

  if (row === null) {
    return null;
  }

  return {
    id: row.id,
    title: row.title,
    restaurantName: row.restaurant.name,
    description: row.description,
    conditions: row.conditions,
    value: row.value,
    validFrom: toDay(row.validFrom),
    validTo: toDay(row.validTo),
    moderation: row.moderation,
  };
}
