import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { catalogSchema } from "../../src/lib/offers/validation";

const catalog = catalogSchema.parse(
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL("../../src/data/fixture-catalog.json", import.meta.url)),
      "utf8",
    ),
  ),
);

describe("catalog fixture", () => {
  it("points every offer at a restaurant that exists", () => {
    const ids = new Set(catalog.restaurants.map((restaurant) => restaurant.id));

    expect(
      catalog.offers
        .filter((offer) => !ids.has(offer.restaurantId))
        .map((offer) => offer.id),
    ).toEqual([]);
  });

  it("keeps shortcodes unique, since they are the identity of a post", () => {
    const shortcodes = catalog.offers.map((offer) => offer.shortcode);

    expect(new Set(shortcodes).size).toBe(shortcodes.length);
  });

  it("keeps offer ids unique, since they are the key of the seed upsert", () => {
    const ids = catalog.offers.map((offer) => offer.id);

    expect(new Set(ids).size).toBe(ids.length);
  });
});
