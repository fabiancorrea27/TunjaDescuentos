import type { OfferReader } from "./offer-reader";
import {
  selectActiveOffers,
  selectCurrentOffers,
  selectOffer,
  selectOffersByRestaurant,
  selectUpcomingOffers,
  summarizeRestaurants,
} from "./query";
import type { Catalog } from "./types";
import type { OfferFilters } from "./validation";

export abstract class CatalogOfferRepository implements OfferReader {
  protected abstract loadCatalog(cityId: string): Promise<Catalog>;

  // The SQL adapter already scopes by city; this defensive pass keeps the
  // in-memory adapter and any future adapter from leaking a restaurant across
  // city boundaries.
  private async scopedCatalog(cityId: string): Promise<Catalog> {
    const catalog = await this.loadCatalog(cityId);
    return {
      ...catalog,
      restaurants: catalog.restaurants.filter(
        (restaurant) => restaurant.cityId === cityId,
      ),
    };
  }

  async getActiveOffers(
    cityId: string,
    today: Date,
    filters: OfferFilters = {},
  ) {
    return selectActiveOffers(await this.scopedCatalog(cityId), today, filters);
  }

  async getUpcomingOffers(
    cityId: string,
    today: Date,
    filters: OfferFilters = {},
  ) {
    return selectUpcomingOffers(
      await this.scopedCatalog(cityId),
      today,
      filters,
    );
  }

  async getAllOffers(cityId: string, today: Date) {
    return selectCurrentOffers(await this.scopedCatalog(cityId), today);
  }

  async getOfferById(cityId: string, id: string, today: Date) {
    return selectOffer(await this.scopedCatalog(cityId), id, today);
  }

  async getRestaurants(
    cityId: string,
    today: Date,
    filters: OfferFilters = {},
  ) {
    return summarizeRestaurants(
      await this.scopedCatalog(cityId),
      today,
      filters,
    );
  }

  async getRestaurantBySlug(cityId: string, slug: string, today: Date) {
    const restaurants = await this.getRestaurants(cityId, today);
    return restaurants.find((restaurant) => restaurant.id === slug);
  }

  async getOffersByRestaurant(
    cityId: string,
    restaurantId: string,
    today: Date,
  ) {
    const catalog = await this.scopedCatalog(cityId);
    if (!catalog.restaurants.some((restaurant) => restaurant.id === restaurantId)) {
      return [];
    }
    return selectOffersByRestaurant(catalog, restaurantId, today);
  }
}
