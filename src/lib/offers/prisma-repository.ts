import type { PrismaClient, Offer as PrismaOffer } from "@/generated/prisma/client";

import { CatalogOfferRepository } from "./catalog-repository";
import { publicRestaurantFilter } from "./visibility";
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

  protected async loadCatalog(cityId: string): Promise<Catalog> {
    const [restaurants, zoneLabels, neighbourhoodLabels] = await Promise.all([
      this.prisma.restaurant.findMany({
        where: { ...publicRestaurantFilter, cityId },
        include: { city: { select: { name: true, department: true } } },
      }),
      this.prisma.zone.findMany({
        where: { cityId },
        select: { slug: true, label: true },
      }),
      this.prisma.neighbourhood.findMany({
        where: { cityId },
        select: { slug: true, label: true },
      }),
    ]);

    const offers = await this.prisma.offer.findMany({
      where: {
        moderation: "approved",
        restaurant: { ...publicRestaurantFilter, cityId },
      },
    });

    const zones = new Map(zoneLabels.map((row) => [row.slug, row.label]));
    const neighbourhoods = new Map(
      neighbourhoodLabels.map((row) => [row.slug, row.label]),
    );

    return {
      restaurants: restaurants.map((row) => ({
        id: row.id,
        name: row.name,
        account: row.account,
        category: row.category,
        cityId: row.cityId,
        cityName: row.city.name,
        cityDepartment: row.city.department,
        neighbourhood: row.neighbourhood,
        neighbourhoodLabel:
          row.neighbourhood === null
            ? null
            : (neighbourhoods.get(row.neighbourhood) ?? row.neighbourhood),
        zone: row.zone,
        zoneLabel:
          row.zone === null ? null : (zones.get(row.zone) ?? row.zone),
        followers: row.followers,
        archivedAt: row.archivedAt === null ? null : toDay(row.archivedAt),
      })),
      offers: offers.map(toOffer),
    };
  }
}
