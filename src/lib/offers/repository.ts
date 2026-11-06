import catalogJson from "@/data/offers.json";

import type { OfferWithRestaurant, Restaurant } from "./types";
import { catalogSchema, getOfferStatus } from "./validation";

const catalog = catalogSchema.parse(catalogJson);

const restaurants = new Map<string, Restaurant>(
  catalog.restaurants.map((restaurant) => [restaurant.id, restaurant]),
);

export function getActiveOffers(today: Date): OfferWithRestaurant[] {
  return catalog.offers
    .filter((offer) => offer.moderation === "approved")
    .flatMap((offer) => {
      const restaurant = restaurants.get(offer.restaurantId);
      if (!restaurant) return [];

      const status = getOfferStatus(offer.validFrom, offer.validTo, today);
      if (status === "expired") return [];

      return [{ ...offer, restaurant, status }];
    })
    .sort((a, b) => a.validTo.localeCompare(b.validTo));
}
