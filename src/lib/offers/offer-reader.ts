import type { OfferWithRestaurant, RestaurantSummary } from "./types";
import type { OfferFilters } from "./validation";

export type OfferReader = {
  getActiveOffers(
    cityId: string,
    today: Date,
    filters?: OfferFilters,
  ): Promise<OfferWithRestaurant[]>;
  getUpcomingOffers(
    cityId: string,
    today: Date,
    filters?: OfferFilters,
  ): Promise<OfferWithRestaurant[]>;
  getAllOffers(
    cityId: string,
    today: Date,
  ): Promise<OfferWithRestaurant[]>;
  getOfferById(
    cityId: string,
    id: string,
    today: Date,
  ): Promise<OfferWithRestaurant | undefined>;
  getRestaurants(
    cityId: string,
    today: Date,
    filters?: OfferFilters,
  ): Promise<RestaurantSummary[]>;
  getRestaurantBySlug(
    cityId: string,
    slug: string,
    today: Date,
  ): Promise<RestaurantSummary | undefined>;
  getOffersByRestaurant(
    cityId: string,
    restaurantId: string,
    today: Date,
  ): Promise<OfferWithRestaurant[]>;
};
