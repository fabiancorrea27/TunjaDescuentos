import { prisma } from "@/lib/db";

export type PublishedOffer = {
  id: string;
  restaurantId: string;
  restaurantName: string;
  cityId: string;
  cityName: string;
  title: string;
  description: string;
  conditions: string;
  value: string;
  validFrom: string;
  validTo: string;
};

export type EditableOffer = PublishedOffer & {
  moderation: string;
};

function toDay(value: Date): string {
  return value.toISOString().slice(0, 10);
}

const offerSelect = {
  id: true,
  restaurantId: true,
  title: true,
  description: true,
  conditions: true,
  value: true,
  validFrom: true,
  validTo: true,
  restaurant: {
    select: { name: true, cityId: true, city: { select: { name: true } } },
  },
} as const;

function toPublished(row: {
  id: string;
  restaurantId: string;
  title: string;
  description: string;
  conditions: string;
  value: string;
  validFrom: Date;
  validTo: Date;
  restaurant: {
    name: string;
    cityId: string;
    city: { name: string };
  };
}): PublishedOffer {
  return {
    id: row.id,
    restaurantId: row.restaurantId,
    title: row.title,
    restaurantName: row.restaurant.name,
    cityId: row.restaurant.cityId,
    cityName: row.restaurant.city.name,
    description: row.description,
    conditions: row.conditions,
    value: row.value,
    validFrom: toDay(row.validFrom),
    validTo: toDay(row.validTo),
  };
}

export async function getPublishedOffers(): Promise<PublishedOffer[]> {
  const rows = await prisma.offer.findMany({
    where: { moderation: "approved" },
    select: offerSelect,
    orderBy: [{ validTo: "asc" }, { id: "asc" }],
  });

  return rows.map(toPublished);
}

export async function getWithdrawnOffers(): Promise<PublishedOffer[]> {
  const rows = await prisma.offer.findMany({
    where: { moderation: "withdrawn" },
    select: offerSelect,
    orderBy: [{ validTo: "asc" }, { id: "asc" }],
  });

  return rows.map(toPublished);
}

export async function getOfferForEdit(
  id: string,
): Promise<EditableOffer | null> {
  const row = await prisma.offer.findUnique({
    where: { id },
    select: { ...offerSelect, moderation: true },
  });

  if (row === null) {
    return null;
  }

  return { ...toPublished(row), moderation: row.moderation };
}
