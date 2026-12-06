import { describe, expect, it } from "vitest";

import { fixtureCatalog } from "@/lib/offers/fixture";
import { InMemoryOfferRepository } from "@/lib/offers/in-memory-repository";

const today = new Date("2026-11-06T12:00:00Z");
const offerReader = new InMemoryOfferRepository(fixtureCatalog);

describe("getRestaurantBySlug", () => {
  it("returns the restaurant with its active offer count", async () => {
    const restaurant = await offerReader.getRestaurantBySlug(
      "papas-burguer",
      today,
    );

    expect(restaurant?.name).toBe("Burger de Prueba");
    expect(restaurant?.activeOffers).toBe(1);
  });

  it("returns undefined for an unknown slug", async () => {
    expect(
      await offerReader.getRestaurantBySlug("no-existe", today),
    ).toBeUndefined();
  });
});

describe("getOffersByRestaurant", () => {
  it("returns only the offers of that restaurant", async () => {
    const ids = (await offerReader.getOffersByRestaurant("papa-paay", today)).map(
      (offer) => offer.id,
    );

    expect(ids).toEqual(["DbMD3a-Bh_J-0"]);
  });

  it("returns nothing for a restaurant without active offers", async () => {
    expect(
      await offerReader.getOffersByRestaurant("no-existe", today),
    ).toHaveLength(0);
  });
});
