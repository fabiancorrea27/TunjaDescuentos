import { snapshot } from "@/lib/audit/snapshot";
import { prisma } from "@/lib/db";
import type { RestaurantDraft } from "@/lib/restaurants/draft";

export type CatalogRestaurant = {
  id: string;
  name: string;
  account: string | null;
  category: string;
  zone: string | null;
  activeOffers: number;
};

export type CreateRestaurantActor = {
  id: string;
  email: string;
};

export async function getCatalogRestaurants(): Promise<CatalogRestaurant[]> {
  const rows = await prisma.restaurant.findMany({
    select: {
      id: true,
      name: true,
      account: true,
      category: true,
      zone: true,
      _count: { select: { offers: { where: { moderation: "approved" } } } },
    },
    orderBy: [{ name: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    account: row.account,
    category: row.category,
    zone: row.zone,
    activeOffers: row._count.offers,
  }));
}

// The audit row shares the transaction with the restaurant: if the log cannot be
// written, the creation rolls back, so a restaurant can never appear without a
// trail.
export async function createRestaurant(
  draft: RestaurantDraft,
  actor: CreateRestaurantActor,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.restaurant.create({
      data: {
        id: draft.id,
        name: draft.name,
        account: draft.account === "" ? null : draft.account,
        category: draft.category,
        zone: draft.zone,
      },
    });

    await tx.auditLog.create({
      data: {
        id: crypto.randomUUID(),
        userId: actor.id,
        userEmail: actor.email,
        action: "create",
        entity: "restaurant",
        entityId: draft.id,
        before: snapshot({}),
        after: snapshot({
          name: draft.name,
          account: draft.account,
          category: draft.category,
          zone: draft.zone,
        }),
      },
    });
  });
}
