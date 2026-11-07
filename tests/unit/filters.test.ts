import { describe, expect, it } from "vitest";

import { getActiveOffers, getFilterOptions } from "@/lib/offers/repository";
import type { FilterOptions } from "@/lib/offers/validation";
import { parseOfferFilters } from "@/lib/offers/validation";

const today = new Date("2026-11-06T12:00:00Z");

const options: FilterOptions = {
  categories: ["hamburguesas", "parrilla"],
  zones: ["Las Quintas", "UPTC"],
};

describe("parseOfferFilters", () => {
  it("keeps the values that exist in the catalog", () => {
    expect(
      parseOfferFilters({ categoria: "parrilla", zona: "UPTC" }, options),
    ).toEqual({ category: "parrilla", zone: "UPTC" });
  });

  it("drops an unknown value instead of breaking the page", () => {
    expect(parseOfferFilters({ categoria: "sushi" }, options)).toEqual({});
  });

  it("drops blank values", () => {
    expect(parseOfferFilters({ categoria: "", zona: "   " }, options)).toEqual(
      {},
    );
  });

  it("takes the first value when the parameter repeats", () => {
    expect(
      parseOfferFilters({ categoria: ["parrilla", "sushi"] }, options),
    ).toEqual({ category: "parrilla" });
  });
});

describe("getActiveOffers", () => {
  it("returns every active offer without filters", () => {
    expect(getActiveOffers(today)).toHaveLength(2);
  });

  it("filters by category", () => {
    const ids = getActiveOffers(today, { category: "parrilla" }).map(
      (offer) => offer.id,
    );

    expect(ids).toEqual(["DbMD3a-Bh_J-0"]);
  });

  it("filters by zone", () => {
    const ids = getActiveOffers(today, { zone: "UPTC" }).map(
      (offer) => offer.id,
    );

    expect(ids).toEqual(["DW99McJjokR-0"]);
  });

  it("returns nothing when both filters point at different restaurants", () => {
    expect(
      getActiveOffers(today, { category: "parrilla", zone: "UPTC" }),
    ).toHaveLength(0);
  });
});

describe("getFilterOptions", () => {
  it("lists the categories and zones present, sorted", () => {
    expect(getFilterOptions(getActiveOffers(today))).toEqual({
      categories: ["hamburguesas", "parrilla"],
      zones: ["Las Quintas", "UPTC"],
    });
  });
});
