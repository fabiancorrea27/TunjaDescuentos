import { describe, expect, it } from "vitest";

import { fixtureCatalog } from "@/lib/offers/fixture";
import { InMemoryOfferRepository } from "@/lib/offers/in-memory-repository";
import { getRestaurantFilterOptions } from "@/lib/offers/query";

const today = new Date("2026-11-06T12:00:00Z");
const city = "tunja";
const offerReader = new InMemoryOfferRepository(fixtureCatalog);

function sortedUnique(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, "es"));
}

describe("getRestaurants", () => {
  it("lists every restaurant, including the ones without active offers", async () => {
    const restaurants = await offerReader.getRestaurants(city, today);

    expect(restaurants).toHaveLength(9);
    expect(
      restaurants.filter((restaurant) => restaurant.activeOffers === 0).length,
    ).toBeGreaterThan(0);
  });

  it("counts the active offers of each restaurant", async () => {
    const restaurants = await offerReader.getRestaurants(city, today);
    const total = restaurants.reduce(
      (sum, restaurant) => sum + restaurant.activeOffers,
      0,
    );

    expect(total).toBe(
      (await offerReader.getActiveOffers(city, today)).length,
    );
    expect(
      restaurants.find((restaurant) => restaurant.id === "papas-burguer")
        ?.activeOffers,
    ).toBe(1);
  });

  it("sorts by name in Spanish", async () => {
    const names = (await offerReader.getRestaurants(city, today)).map(
      (restaurant) => restaurant.name,
    );
    const sorted = [...names].sort((a, b) => a.localeCompare(b, "es"));

    expect(names).toEqual(sorted);
  });

  it("filters by category", async () => {
    const restaurants = await offerReader.getRestaurants(city, today, {
      category: "parrilla",
    });

    expect(restaurants.map((restaurant) => restaurant.name)).toEqual([
      "Asadero de Prueba",
      "Parrilla de Prueba",
    ]);
  });

  it("filters by zone", async () => {
    const restaurants = await offerReader.getRestaurants(city, today, {
      zone: "norte",
    });

    expect(restaurants.map((restaurant) => restaurant.name)).toEqual([
      "Burger de Prueba",
      "Parrilla de Prueba",
      "Saludable de Prueba",
      "Taquería de Prueba",
    ]);
  });

  it("returns nothing in another city", async () => {
    expect(await offerReader.getRestaurants("bogota", today)).toHaveLength(0);
  });
});

describe("getRestaurantFilterOptions", () => {
  it("lists the categories and zones present, without duplicates and sorted", async () => {
    const restaurants = await offerReader.getRestaurants(city, today);
    const categories = sortedUnique(
      restaurants.map((restaurant) => restaurant.category),
    );
    const zones = [
      ...new Map(
        restaurants.flatMap((restaurant) =>
          restaurant.zone === null
            ? []
            : [
                [
                  restaurant.zone,
                  restaurant.zoneLabel ?? restaurant.zone,
                ] as const,
              ],
        ),
      ).entries(),
    ]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, "es"));

    expect(getRestaurantFilterOptions(restaurants)).toEqual({
      categories,
      zones,
    });
    expect(categories).toHaveLength(8);
    expect(zones).toHaveLength(3);
  });
});
