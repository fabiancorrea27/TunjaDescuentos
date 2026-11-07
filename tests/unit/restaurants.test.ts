import { describe, expect, it } from "vitest";

import {
  getRestaurantFilterOptions,
  getRestaurants,
} from "@/lib/offers/repository";

const today = new Date("2026-11-06T12:00:00Z");

describe("getRestaurants", () => {
  it("lists every restaurant with its active offer count", () => {
    const restaurants = getRestaurants(today);

    expect(restaurants).toHaveLength(2);
    expect(
      restaurants.map((restaurant) => [
        restaurant.name,
        restaurant.activeOffers,
      ]),
    ).toEqual([
      ["Papá Pa'ay", 1],
      ["Papas Burguer", 1],
    ]);
  });

  it("sorts by name in Spanish", () => {
    const names = getRestaurants(today).map((restaurant) => restaurant.name);
    const sorted = [...names].sort((a, b) => a.localeCompare(b, "es"));

    expect(names).toEqual(sorted);
  });

  it("filters by category", () => {
    const restaurants = getRestaurants(today, { category: "parrilla" });

    expect(restaurants.map((restaurant) => restaurant.name)).toEqual([
      "Papá Pa'ay",
    ]);
  });

  it("filters by zone", () => {
    const restaurants = getRestaurants(today, { zone: "UPTC" });

    expect(restaurants.map((restaurant) => restaurant.name)).toEqual([
      "Papas Burguer",
    ]);
  });
});

describe("getRestaurantFilterOptions", () => {
  it("lists the categories and zones present, sorted", () => {
    expect(getRestaurantFilterOptions(getRestaurants(today))).toEqual({
      categories: ["hamburguesas", "parrilla"],
      zones: ["Las Quintas", "UPTC"],
    });
  });
});
