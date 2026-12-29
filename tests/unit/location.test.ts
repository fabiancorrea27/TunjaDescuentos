import { describe, expect, it } from "vitest";

import { validateRestaurantLocation } from "@/lib/locations/location";
import type { CityLocationData } from "@/lib/locations/repository";

const city: CityLocationData = {
  city: { id: "tunja", name: "Tunja", department: "Boyacá", archived: false },
  zones: [
    { id: "tunja-centro", slug: "centro", label: "Centro", position: 1, archived: false },
    { id: "tunja-norte", slug: "norte", label: "Norte", position: 2, archived: false },
    { id: "tunja-vieja", slug: "vieja", label: "Vieja", position: 3, archived: true },
  ],
  neighbourhoods: [
    {
      id: "tunja-maldonado",
      zone: "centro",
      slug: "maldonado",
      label: "Maldonado",
      position: 1,
      archived: false,
    },
    {
      id: "tunja-las-quintas",
      zone: "norte",
      slug: "las-quintas",
      label: "Las Quintas",
      position: 2,
      archived: false,
    },
    {
      id: "tunja-viejo-barrio",
      zone: "vieja",
      slug: "viejo-barrio",
      label: "Viejo Barrio",
      position: 3,
      archived: false,
    },
  ],
};

describe("validateRestaurantLocation", () => {
  it("derives the zone from the chosen neighbourhood", () => {
    expect(
      validateRestaurantLocation(
        { cityId: "tunja", zone: "", neighbourhood: "maldonado" },
        city,
      ),
    ).toEqual({ ok: true, zone: "centro", neighbourhood: "maldonado" });
  });

  it("accepts a zone without a neighbourhood", () => {
    expect(
      validateRestaurantLocation(
        { cityId: "tunja", zone: "norte", neighbourhood: "" },
        city,
      ),
    ).toEqual({ ok: true, zone: "norte", neighbourhood: null });
  });

  it("rejects a neighbourhood that is not in the city catalogue", () => {
    const result = validateRestaurantLocation(
      { cityId: "tunja", zone: "", neighbourhood: "marte" },
      city,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.neighbourhood).toBeDefined();
  });

  it("rejects a zone that does not match the neighbourhood", () => {
    const result = validateRestaurantLocation(
      { cityId: "tunja", zone: "sur", neighbourhood: "maldonado" },
      city,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.zone).toBeDefined();
  });

  it("rejects an unknown city", () => {
    const result = validateRestaurantLocation(
      { cityId: "tunja", zone: "centro", neighbourhood: null },
      null,
    );
    expect(result.ok).toBe(false);
  });

  it("rejects assigning a new restaurant to an archived city", () => {
    const archived = {
      ...city,
      city: { ...city.city, archived: true },
    };
    const result = validateRestaurantLocation(
      { cityId: "tunja", zone: "centro", neighbourhood: "maldonado" },
      archived,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.cityId).toBeDefined();
  });

  it("keeps a legacy value unchanged when the restaurant is only being edited elsewhere", () => {
    const existing = {
      cityId: "tunja",
      zone: "legacy-zone",
      neighbourhood: "legacy-barrio",
    };
    expect(
      validateRestaurantLocation(
        { cityId: "tunja", zone: "legacy-zone", neighbourhood: "legacy-barrio" },
        city,
        existing,
      ),
    ).toEqual({
      ok: true,
      zone: "legacy-zone",
      neighbourhood: "legacy-barrio",
    });
  });

  it("rejects a new archived zone unless it is the current value", () => {
    const result = validateRestaurantLocation(
      { cityId: "tunja", zone: "vieja", neighbourhood: "" },
      city,
    );
    expect(result.ok).toBe(false);
  });
});
