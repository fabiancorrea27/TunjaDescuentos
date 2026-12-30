import { beforeEach, describe, expect, it } from "vitest";

import { fixtureCatalog } from "@/lib/offers/fixture";
import { InMemoryOfferRepository } from "@/lib/offers/in-memory-repository";
import { getFilterOptions } from "@/lib/offers/query";
import type { OfferWithRestaurant } from "@/lib/offers/types";
import type { FilterOptions } from "@/lib/offers/validation";
import { parseOfferFilters } from "@/lib/offers/validation";

const today = new Date("2026-11-06T12:00:00Z");
const city = "tunja";

let offerReader: InMemoryOfferRepository;

beforeEach(() => {
  offerReader = new InMemoryOfferRepository(fixtureCatalog);
});

const options: FilterOptions = {
  categories: ["hamburguesas", "parrilla"],
  zones: [
    { value: "las-quintas", label: "Las Quintas" },
    { value: "UPTC", label: "UPTC" },
  ],
};

function sortedUnique(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, "es"));
}

describe("parseOfferFilters", () => {
  it("keeps the values that exist in the catalog", () => {
    expect(
      parseOfferFilters(
        { categoria: "parrilla", zona: "las-quintas" },
        options,
      ),
    ).toEqual({ category: "parrilla", zone: "las-quintas" });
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
  it("returns only the offers running today", async () => {
    const offers = await offerReader.getActiveOffers(city, today);

    expect(offers.length).toBeGreaterThan(1);
    expect(
      offers.every(
        (offer) => offer.status === "active" || offer.status === "expiring",
      ),
    ).toBe(true);
  });

  it("filters by category", async () => {
    const offers = await offerReader.getActiveOffers(city, today, {
      category: "parrilla",
    });

    expect(
      offers.every((offer) => offer.restaurant.category === "parrilla"),
    ).toBe(true);
    expect(offers.map((offer) => offer.id)).toEqual([
      "DbMD3a-Bh_J-0",
      "CORRALFam-0",
    ]);
  });

  it("filters by zone", async () => {
    const offers = await offerReader.getActiveOffers(city, today, {
      zone: "norte",
    });

    expect(offers.every((offer) => offer.restaurant.zone === "norte")).toBe(
      true,
    );
    expect(offers.map((offer) => offer.id)).toEqual([
      "DbMD3a-Bh_J-0",
      "DW99McJjokR-0",
    ]);
  });

  it("returns nothing when both filters point at different restaurants", async () => {
    expect(
      await offerReader.getActiveOffers(city, today, {
        category: "postres",
        zone: "oriente",
      }),
    ).toHaveLength(0);
  });

  it("sorts by the end of the validity window", async () => {
    const endsAt = (await offerReader.getActiveOffers(city, today)).map(
      (offer) => offer.validTo,
    );

    expect(endsAt).toEqual([...endsAt].sort());
  });

  it("does not return offers from another city", async () => {
    expect(await offerReader.getActiveOffers("bogota", today)).toHaveLength(0);
  });
});

describe("getFilterOptions", () => {
  it("lists the categories and zones present, without duplicates and sorted", async () => {
    const offers: OfferWithRestaurant[] = await offerReader.getActiveOffers(
      city,
      today,
    );
    const categories = sortedUnique(
      offers.map((offer) => offer.restaurant.category),
    );
    const zones = [
      ...new Map(
        offers.flatMap((offer) =>
          offer.restaurant.zone === null
            ? []
            : [
                [
                  offer.restaurant.zone,
                  offer.restaurant.zoneLabel ?? offer.restaurant.zone,
                ] as const,
              ],
        ),
      ).entries(),
    ]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, "es"));

    expect(getFilterOptions(offers)).toEqual({ categories, zones });
    expect(categories).toContain("cafetería");
    expect(zones.map((zone) => zone.value)).toContain("centro");
    expect(zones.find((zone) => zone.value === "centro")?.label).toBe("Centro");
  });
});
