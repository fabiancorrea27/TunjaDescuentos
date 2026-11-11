import { prisma } from "@/lib/db";

import type { DetailLookup } from "./detail-path";

export async function detailExists(lookup: DetailLookup): Promise<boolean> {
  if (lookup.kind === "offer") {
    const offer = await prisma.offer.findFirst({
      where: { id: lookup.id, moderation: "approved" },
      select: { id: true },
    });

    return offer !== null;
  }

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: lookup.id },
    select: { id: true },
  });

  return restaurant !== null;
}
