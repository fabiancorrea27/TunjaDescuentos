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
    // A row written before the contact column existed still carries it inline,
    // so the suffix is removed here.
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
    // Archived restaurants are excluded here, not in each selector: every public
    // view loads the catalogue through this method, and resolveOffers already
    // drops an offer whose restaurant is missing. Filtering once is what makes
    // archiving hide the restaurant and all of its offers everywhere.
    const [restaurants, offers] = await Promise.all([
      this.prisma.restaurant.findMany({ where: { archivedAt: null } }),
      this.prisma.offer.findMany({ where: { moderation: "approved" } }),
    ]);

    return {
      restaurants: restaurants.map((row) => ({
        ...row,
        archivedAt: row.archivedAt === null ? null : toDay(row.archivedAt),
      })),
      offers: offers.map(toOffer),
    };
  }
}
