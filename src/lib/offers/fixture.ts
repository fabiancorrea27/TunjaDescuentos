import catalogJson from "@/data/fixture-catalog.json";
import locationsJson from "@/data/locations.json";

import { locationsSeedSchema } from "@/lib/locations/catalog";

import type { Catalog } from "./types";
import { catalogSchema } from "./validation";

// Invented restaurants and offers, so the tests have a catalogue without the
// repository carrying the real business data. Ids are stable because several
// specs assert on them.
const parsed = catalogSchema.parse(catalogJson);
const locations = locationsSeedSchema.parse(locationsJson);

const cities = new Map(
  locations.cities.map((city) => [
    city.id,
    { name: city.name, department: city.department },
  ]),
);
const zoneLabels = new Map(
  locations.cities.flatMap((city) =>
    city.zones.map((zone) => [`${city.id}:${zone.slug}`, zone.label]),
  ),
);
const neighbourhoodLabels = new Map(
  locations.cities.flatMap((city) =>
    city.neighbourhoods.map((neighbourhood) => [
      `${city.id}:${neighbourhood.slug}`,
      neighbourhood.label,
    ]),
  ),
);

export const fixtureCatalog: Catalog = {
  restaurants: parsed.restaurants.map((restaurant) => {
    const city = cities.get(restaurant.cityId) ?? {
      name: restaurant.cityId,
      department: "",
    };
    return {
      id: restaurant.id,
      name: restaurant.name,
      account: restaurant.account,
      category: restaurant.category,
      cityId: restaurant.cityId,
      cityName: city.name,
      cityDepartment: city.department,
      neighbourhood: restaurant.neighbourhood,
      neighbourhoodLabel:
        restaurant.neighbourhood === null
          ? null
          : (neighbourhoodLabels.get(
              `${restaurant.cityId}:${restaurant.neighbourhood}`,
            ) ?? restaurant.neighbourhood),
      zone: restaurant.zone,
      zoneLabel:
        restaurant.zone === null
          ? null
          : (zoneLabels.get(`${restaurant.cityId}:${restaurant.zone}`) ??
            restaurant.zone),
      followers: restaurant.followers,
      archivedAt: restaurant.archivedAt,
    };
  }),
  offers: parsed.offers,
};
