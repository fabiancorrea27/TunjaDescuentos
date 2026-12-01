import { prisma } from "@/lib/db";

export type ModerationDecision = "approved" | "rejected";

export type PendingOffer = {
  id: string;
  title: string;
  description: string;
  restaurantName: string;
  source: string;
  publishedAt: string;
  validFrom: string;
  validTo: string;
};

function toDay(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export async function getPendingOffers(): Promise<PendingOffer[]> {
  const rows = await prisma.offer.findMany({
    where: { moderation: "pending" },
    include: { restaurant: { select: { name: true } } },
    orderBy: [{ publishedAt: "asc" }, { id: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    restaurantName: row.restaurant.name,
    source: row.source,
    publishedAt: toDay(row.publishedAt),
    validFrom: toDay(row.validFrom),
    validTo: toDay(row.validTo),
  }));
}

export async function setOfferModeration(
  id: string,
  moderation: ModerationDecision,
  reviewedBy: string,
): Promise<void> {
  await prisma.offer.update({
    where: { id },
    data: { moderation, reviewedBy, reviewedAt: new Date() },
  });
}
