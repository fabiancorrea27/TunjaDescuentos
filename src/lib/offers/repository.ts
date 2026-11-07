import catalogJson from "@/data/offers.json";

import type {
  Offer,
  OfferWithRestaurant,
  Restaurant,
  RestaurantSummary,
} from "./types";
import type { FilterOptions, OfferFilters } from "./validation";
import {
  WEEK_WINDOW_DAYS,
  catalogSchema,
  getOfferStatus,
  startsWithinDays,
} from "./validation";

const catalog = catalogSchema.parse(catalogJson);

const restaurants = new Map<string, Restaurant>(
  catalog.restaurants.map((restaurant) => [restaurant.id, restaurant]),
);

function resolveOffers(today: Date): OfferWithRestaurant[] {
  return catalog.offers
    .filter((offer) => offer.moderation === "approved")
    .flatMap((offer) => {
      const restaurant = restaurants.get(offer.restaurantId);
      if (!restaurant) return [];

      return [
        {
          ...offer,
          restaurant,
          status: getOfferStatus(offer.validFrom, offer.validTo, today),
        },
      ];
    });
}

function matchesRestaurant(
  restaurant: Restaurant,
  filters: OfferFilters,
): boolean {
  if (
    filters.category !== undefined &&
    restaurant.category !== filters.category
  ) {
    return false;
  }

  if (filters.zone !== undefined && restaurant.zone !== filters.zone) {
    return false;
  }

  return true;
}

function matchesFilters(
  offer: OfferWithRestaurant,
  filters: OfferFilters,
): boolean {
  return matchesRestaurant(offer.restaurant, filters);
}

function isUsable(offer: OfferWithRestaurant): boolean {
  return offer.status === "active" || offer.status === "expiring";
}

export function getActiveOffers(
  today: Date,
  filters: OfferFilters = {},
): OfferWithRestaurant[] {
  return resolveOffers(today)
    .filter(isUsable)
    .filter((offer) => matchesFilters(offer, filters))
    .sort((a, b) => a.validTo.localeCompare(b.validTo));
}

function byStartThenTitle(a: Offer, b: Offer): number {
  return (
    a.validFrom.localeCompare(b.validFrom) ||
    a.title.localeCompare(b.title, "es")
  );
}

export function getOfferById(
  id: string,
  today: Date,
): OfferWithRestaurant | undefined {
  return resolveOffers(today).find((offer) => offer.id === id);
}

export function getAllOffers(today: Date): OfferWithRestaurant[] {
  return resolveOffers(today).filter((offer) => offer.status !== "expired");
}

export function getUpcomingOffers(
  today: Date,
  filters: OfferFilters = {},
): OfferWithRestaurant[] {
  return resolveOffers(today)
    .filter((offer) => offer.status !== "expired")
    .filter((offer) =>
      startsWithinDays(offer.validFrom, today, WEEK_WINDOW_DAYS),
    )
    .filter((offer) => matchesFilters(offer, filters))
    .sort(byStartThenTitle);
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

export function getRestaurantFilterOptions(
  restaurants: Restaurant[],
): FilterOptions {
  return {
    categories: sortedUnique(restaurants.map((item) => item.category)),
    zones: sortedUnique(
      restaurants.flatMap((item) =>
        item.zone === null ? [] : [item.zone],
      ),
    ),
  };
}

export function getRestaurants(
  today: Date,
  filters: OfferFilters = {},
): RestaurantSummary[] {
  const counts = new Map<string, number>();
  for (const offer of getActiveOffers(today)) {
    counts.set(offer.restaurantId, (counts.get(offer.restaurantId) ?? 0) + 1);
  }

  return catalog.restaurants
    .map((restaurant) => ({
      ...restaurant,
      activeOffers: counts.get(restaurant.id) ?? 0,
    }))
    .filter((restaurant) => matchesRestaurant(restaurant, filters))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export function getRestaurantBySlug(
  slug: string,
  today: Date,
): RestaurantSummary | undefined {
  return getRestaurants(today).find((restaurant) => restaurant.id === slug);
}

export function getOffersByRestaurant(
  restaurantId: string,
  today: Date,
): OfferWithRestaurant[] {
  return getActiveOffers(today).filter(
    (offer) => offer.restaurantId === restaurantId,
  );
}
