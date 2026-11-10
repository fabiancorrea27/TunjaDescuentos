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
  protected abstract loadCatalog(): Promise<Catalog>;

  async getActiveOffers(today: Date, filters: OfferFilters = {}) {
    return selectActiveOffers(await this.loadCatalog(), today, filters);
  }

  async getUpcomingOffers(today: Date, filters: OfferFilters = {}) {
    return selectUpcomingOffers(await this.loadCatalog(), today, filters);
  }

  async getAllOffers(today: Date) {
    return selectCurrentOffers(await this.loadCatalog(), today);
  }

  async getOfferById(id: string, today: Date) {
    return selectOffer(await this.loadCatalog(), id, today);
  }

  async getRestaurants(today: Date, filters: OfferFilters = {}) {
    return summarizeRestaurants(await this.loadCatalog(), today, filters);
  }

  async getRestaurantBySlug(slug: string, today: Date) {
    const restaurants = await this.getRestaurants(today);
    return restaurants.find((restaurant) => restaurant.id === slug);
  }

  async getOffersByRestaurant(restaurantId: string, today: Date) {
    return selectOffersByRestaurant(
      await this.loadCatalog(),
      restaurantId,
      today,
    );
  }
}
