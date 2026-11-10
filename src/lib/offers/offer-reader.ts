import type { OfferWithRestaurant, RestaurantSummary } from "./types";
import type { OfferFilters } from "./validation";

export type OfferReader = {
  getActiveOffers(
    today: Date,
    filters?: OfferFilters,
  ): Promise<OfferWithRestaurant[]>;
  getUpcomingOffers(
    today: Date,
    filters?: OfferFilters,
  ): Promise<OfferWithRestaurant[]>;
  getAllOffers(today: Date): Promise<OfferWithRestaurant[]>;
  getOfferById(
    id: string,
    today: Date,
  ): Promise<OfferWithRestaurant | undefined>;
  getRestaurants(
    today: Date,
    filters?: OfferFilters,
  ): Promise<RestaurantSummary[]>;
  getRestaurantBySlug(
    slug: string,
    today: Date,
  ): Promise<RestaurantSummary | undefined>;
  getOffersByRestaurant(
    restaurantId: string,
    today: Date,
  ): Promise<OfferWithRestaurant[]>;
};
