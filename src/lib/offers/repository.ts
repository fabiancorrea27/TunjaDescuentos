import catalogJson from "@/data/offers.json";

import type { OfferWithRestaurant, Restaurant } from "./types";
import type { FilterOptions, OfferFilters } from "./validation";
import { catalogSchema, getOfferStatus } from "./validation";

const catalog = catalogSchema.parse(catalogJson);

const restaurants = new Map<string, Restaurant>(
  catalog.restaurants.map((restaurant) => [restaurant.id, restaurant]),
);

function matchesFilters(
  offer: OfferWithRestaurant,
  filters: OfferFilters,
): boolean {
  if (
    filters.category !== undefined &&
    offer.restaurant.category !== filters.category
  ) {
    return false;
  }

  if (filters.zone !== undefined && offer.restaurant.zone !== filters.zone) {
    return false;
  }

  return true;
}

export function getActiveOffers(
  today: Date,
  filters: OfferFilters = {},
): OfferWithRestaurant[] {
  return catalog.offers
    .filter((offer) => offer.moderation === "approved")
    .flatMap((offer) => {
      const restaurant = restaurants.get(offer.restaurantId);
      if (!restaurant) return [];

      const status = getOfferStatus(offer.validFrom, offer.validTo, today);
      if (status === "expired") return [];

      return [{ ...offer, restaurant, status }];
    })
    .filter((offer) => matchesFilters(offer, filters))
    .sort((a, b) => a.validTo.localeCompare(b.validTo));
}

function sortedUnique(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, "es"));
}

export function getFilterOptions(
  offers: OfferWithRestaurant[],
): FilterOptions {
  return {
    categories: sortedUnique(
      offers.map((offer) => offer.restaurant.category),
    ),
    zones: sortedUnique(
      offers.flatMap((offer) =>
        offer.restaurant.zone === null ? [] : [offer.restaurant.zone],
      ),
    ),
  };
}
