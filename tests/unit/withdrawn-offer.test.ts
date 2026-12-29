import { describe, expect, it } from "vitest";

import { fixtureCatalog } from "@/lib/offers/fixture";
import { InMemoryOfferRepository } from "@/lib/offers/in-memory-repository";
import type { Catalog } from "@/lib/offers/types";

const today = new Date("2026-11-06T12:00:00Z");
const city = "tunja";
const published = "DbMD3a-Bh_J-0";

function catalogWith(state: "approved" | "withdrawn"): Catalog {
  return {
    ...fixtureCatalog,
    offers: fixtureCatalog.offers.map((offer) =>
      offer.id === published ? { ...offer, moderation: state } : offer,
    ),
  };
}

describe("a withdrawn offer", () => {
  it("is in the catalog while it is approved", async () => {
    const reader = new InMemoryOfferRepository(catalogWith("approved"));

    expect(await reader.getOfferById(city, published, today)).toBeDefined();
    expect(
      (await reader.getAllOffers(city, today)).some(
        (offer) => offer.id === published,
      ),
    ).toBe(true);
  });

  it("is gone from the catalog once withdrawn", async () => {
    const reader = new InMemoryOfferRepository(catalogWith("withdrawn"));

    expect(await reader.getOfferById(city, published, today)).toBeUndefined();
    expect(
      (await reader.getAllOffers(city, today)).some(
        (offer) => offer.id === published,
      ),
    ).toBe(false);
    expect(
      (await reader.getActiveOffers(city, today)).some(
        (offer) => offer.id === published,
      ),
    ).toBe(false);
  });

  it("still leaves the restaurant in the list", async () => {
    const reader = new InMemoryOfferRepository(catalogWith("withdrawn"));

    expect(
      await reader.getRestaurantBySlug(city, "papa-paay", today),
    ).toBeDefined();
  });

  it("comes back when the moderation state is approved again", async () => {
    const reader = new InMemoryOfferRepository(catalogWith("approved"));

    expect(await reader.getOfferById(city, published, today)).toBeDefined();
  });
});
