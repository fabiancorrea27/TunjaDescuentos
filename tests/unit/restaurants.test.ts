import { describe, expect, it } from "vitest";

import {
  getActiveOffers,
  getRestaurantFilterOptions,
  getRestaurants,
} from "@/lib/offers/repository";

const today = new Date("2026-11-06T12:00:00Z");

function sortedUnique(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, "es"));
}

describe("getRestaurants", () => {
  it("lists every restaurant, including the ones without active offers", () => {
    const restaurants = getRestaurants(today);

    expect(restaurants).toHaveLength(9);
    expect(
      restaurants.filter((restaurant) => restaurant.activeOffers === 0).length,
    ).toBeGreaterThan(0);
  });

  it("counts the active offers of each restaurant", () => {
    const restaurants = getRestaurants(today);
    const total = restaurants.reduce(
      (sum, restaurant) => sum + restaurant.activeOffers,
      0,
    );

    expect(total).toBe(getActiveOffers(today).length);
    expect(
      restaurants.find((restaurant) => restaurant.id === "papas-burguer")
        ?.activeOffers,
    ).toBe(1);
  });

  it("sorts by name in Spanish", () => {
    const names = getRestaurants(today).map((restaurant) => restaurant.name);
    const sorted = [...names].sort((a, b) => a.localeCompare(b, "es"));

    expect(names).toEqual(sorted);
  });

  it("filters by category", () => {
    const restaurants = getRestaurants(today, { category: "parrilla" });

    expect(restaurants.map((restaurant) => restaurant.name)).toEqual([
      "El Corral Boyacá",
      "Papá Pa'ay",
    ]);
  });

  it("filters by zone", () => {
    const restaurants = getRestaurants(today, { zone: "UPTC" });

    expect(restaurants.map((restaurant) => restaurant.name)).toEqual([
      "Papas Burguer",
      "Verde Vivo",
    ]);
  });
});

describe("getRestaurantFilterOptions", () => {
  it("lists the categories and zones present, without duplicates and sorted", () => {
    const restaurants = getRestaurants(today);
    const categories = sortedUnique(
      restaurants.map((restaurant) => restaurant.category),
    );
    const zones = sortedUnique(
      restaurants.flatMap((restaurant) =>
        restaurant.zone === null ? [] : [restaurant.zone],
      ),
    );

    expect(getRestaurantFilterOptions(restaurants)).toEqual({
      categories,
      zones,
    });
    expect(categories).toHaveLength(8);
    expect(zones).toHaveLength(4);
  });
});
