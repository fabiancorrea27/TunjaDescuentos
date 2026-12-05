import type {
  Offer as PrismaOffer,
  PrismaClient,
} from "@/generated/prisma/client";

import { CatalogOfferRepository } from "./catalog-repository";
import { withoutContactSuffix } from "./public-conditions";
import type { Catalog, Offer } from "./types";

function toDay(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function toOffer(row: PrismaOffer): Offer {
  return {
    id: row.id,
    restaurantId: row.restaurantId,
    title: row.title,
    description: row.description,
    // The submitter's contact has its own column now; a row written before that
    // column existed still carries it inline, so the suffix is removed here.
    conditions: withoutContactSuffix(row.conditions),
    type: row.type,
    value: row.value,
    validFrom: toDay(row.validFrom),
    validTo: toDay(row.validTo),
    publishedAt: toDay(row.publishedAt),
    shortcode: row.shortcode,
    url: row.url,
    confidence: row.confidence,
    source: row.source,
    moderation: row.moderation,
  };
}

export class PrismaOfferRepository extends CatalogOfferRepository {
  constructor(private readonly prisma: PrismaClient) {
    super();
  }

  protected async loadCatalog(): Promise<Catalog> {
    const [restaurants, offers] = await Promise.all([
      this.prisma.restaurant.findMany(),
      this.prisma.offer.findMany({ where: { moderation: "approved" } }),
    ]);

    return {
      restaurants,
      offers: offers.map(toOffer),
    };
  }
}
