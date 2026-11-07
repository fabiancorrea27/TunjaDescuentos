import { describe, expect, it } from "vitest";

import {
  getOffersByRestaurant,
  getRestaurantBySlug,
} from "@/lib/offers/repository";

const today = new Date("2026-11-06T12:00:00Z");

describe("getRestaurantBySlug", () => {
  it("returns the restaurant with its active offer count", () => {
    const restaurant = getRestaurantBySlug("papas-burguer", today);

    expect(restaurant?.name).toBe("Papas Burguer");
    expect(restaurant?.activeOffers).toBe(1);
  });

  it("returns undefined for an unknown slug", () => {
    expect(getRestaurantBySlug("no-existe", today)).toBeUndefined();
  });
});

describe("getOffersByRestaurant", () => {
  it("returns only the offers of that restaurant", () => {
    const ids = getOffersByRestaurant("papa-paay", today).map(
      (offer) => offer.id,
    );

    expect(ids).toEqual(["DbMD3a-Bh_J-0"]);
  });

  it("returns nothing for a restaurant without active offers", () => {
    expect(getOffersByRestaurant("no-existe", today)).toHaveLength(0);
  });
});
