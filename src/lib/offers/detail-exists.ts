import { prisma } from "@/lib/db";

import type { DetailLookup } from "./detail-path";
import { publicRestaurantFilter } from "./visibility";

export async function detailExists(lookup: DetailLookup): Promise<boolean> {
  if (lookup.kind === "offer") {
    const offer = await prisma.offer.findFirst({
      where: {
        id: lookup.id,
        moderation: "approved",
        restaurant: {
          ...publicRestaurantFilter,
          cityId: lookup.cityId,
        },
      },
      select: { id: true },
    });

    return offer !== null;
  }

  // An archived or unapproved restaurant answers as absent, so its URL 404s
  // right away instead of rendering a page the catalogue no longer lists.
  const restaurant = await prisma.restaurant.findFirst({
    where: {
      id: lookup.id,
      cityId: lookup.cityId,
      moderation: publicRestaurantFilter.moderation,
      archivedAt: publicRestaurantFilter.archivedAt,
      city: publicRestaurantFilter.city,
    },
    select: { id: true },
  });

  return restaurant !== null;
}
