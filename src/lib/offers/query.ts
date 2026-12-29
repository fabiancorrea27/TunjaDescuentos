import type { Catalog, OfferWithRestaurant, Restaurant, RestaurantSummary } from "./types";
import type { FilterOption, FilterOptions, OfferFilters } from "./validation";
import { WEEK_WINDOW_DAYS, getOfferStatus, startsWithinDays } from "./validation";

export function matchesRestaurant(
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

function resolveOffers(catalog: Catalog, today: Date): OfferWithRestaurant[] {
  const restaurants = new Map<string, Restaurant>(
    catalog.restaurants.map((restaurant) => [restaurant.id, restaurant]),
  );

  return catalog.offers
    .filter((offer) => offer.moderation === "approved")
    .sort((a, b) => a.id.localeCompare(b.id))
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

function isUsable(offer: OfferWithRestaurant): boolean {
  return offer.status === "active" || offer.status === "expiring";
}

function byStartThenTitle(a: OfferWithRestaurant, b: OfferWithRestaurant): number {
  return (
    a.validFrom.localeCompare(b.validFrom) ||
    a.title.localeCompare(b.title, "es")
  );
}

function sortedUnique(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, "es"));
}

function zoneOptions(restaurants: Restaurant[]): FilterOption[] {
  const zones = new Map<string, string>();
  for (const restaurant of restaurants) {
    if (restaurant.zone !== null) {
      zones.set(
        restaurant.zone,
        restaurant.zoneLabel ?? restaurant.zone,
      );
    }
  }
  return [...zones.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, "es"));
}

export function selectActiveOffers(
  catalog: Catalog,
  today: Date,
  filters: OfferFilters = {},
): OfferWithRestaurant[] {
  return resolveOffers(catalog, today)
    .filter(isUsable)
    .filter((offer) => matchesRestaurant(offer.restaurant, filters))
    .sort((a, b) => a.validTo.localeCompare(b.validTo));
}

export function selectUpcomingOffers(
  catalog: Catalog,
  today: Date,
  filters: OfferFilters = {},
): OfferWithRestaurant[] {
  return resolveOffers(catalog, today)
    .filter((offer) => offer.status !== "expired")
    .filter((offer) =>
      startsWithinDays(offer.validFrom, today, WEEK_WINDOW_DAYS),
    )
    .filter((offer) => matchesRestaurant(offer.restaurant, filters))
    .sort(byStartThenTitle);
}

export function selectCurrentOffers(
  catalog: Catalog,
  today: Date,
): OfferWithRestaurant[] {
  return resolveOffers(catalog, today).filter(
    (offer) => offer.status !== "expired",
  );
}

export function selectOffer(
  catalog: Catalog,
  id: string,
  today: Date,
): OfferWithRestaurant | undefined {
  return resolveOffers(catalog, today).find((offer) => offer.id === id);
}

export function summarizeRestaurants(
  catalog: Catalog,
  today: Date,
  filters: OfferFilters = {},
): RestaurantSummary[] {
  const counts = new Map<string, number>();
  for (const offer of selectActiveOffers(catalog, today)) {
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

export function selectOffersByRestaurant(
  catalog: Catalog,
  restaurantId: string,
  today: Date,
): OfferWithRestaurant[] {
  return selectActiveOffers(catalog, today).filter(
    (offer) => offer.restaurantId === restaurantId,
  );
}

export function getFilterOptions(
  offers: OfferWithRestaurant[],
): FilterOptions {
  return {
    categories: sortedUnique(
      offers.map((offer) => offer.restaurant.category),
    ),
    zones: zoneOptions(offers.map((offer) => offer.restaurant)),
  };
}

export function getRestaurantFilterOptions(
  restaurants: Restaurant[],
): FilterOptions {
  return {
    categories: sortedUnique(restaurants.map((item) => item.category)),
    zones: zoneOptions(restaurants),
  };
}
