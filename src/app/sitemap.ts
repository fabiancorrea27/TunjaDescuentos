import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { getCachedPublicCities } from "@/lib/locations/city";
import { offerReader } from "@/lib/offers/repository";
import { cityPath, siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();

  const today = new Date();

  // The serializer writes the entry url into a <loc> with no XML escaping and
  // the id comes from the database, so the segment is encoded here.
  const segment = (value: string) => encodeURIComponent(value);
  const cities = await getCachedPublicCities();

  const paths = [
    "/",
    "/privacidad",
    "/terminos",
  ];

  for (const city of cities) {
    const base = cityPath(city.id);
    paths.push(
      base,
      cityPath(city.id, "/proximas-ofertas"),
      cityPath(city.id, "/restaurantes"),
      cityPath(city.id, "/enviar"),
      cityPath(city.id, "/agregar-restaurante"),
    );

    const [restaurants, offers] = await Promise.all([
      offerReader.getRestaurants(city.id, today),
      offerReader.getAllOffers(city.id, today),
    ]);

    paths.push(
      ...restaurants.map((restaurant) =>
        cityPath(city.id, `/restaurantes/${segment(restaurant.id)}`),
      ),
      ...offers.map((offer) =>
        cityPath(city.id, `/oferta/${segment(offer.id)}`),
      ),
    );
  }

  // No lastmod: the schema keeps no updated timestamp, so any date here is a
  // guess, and a date that changes on every request teaches crawlers to ignore it.
  const cityHomes = new Set(cities.map((city) => cityPath(city.id)));
  return paths.map((path) => ({
    url: `${siteUrl}${path}`,
    changeFrequency: "daily",
    priority: path === "/" ? 1 : cityHomes.has(path) ? 0.8 : 0.6,
  }));
}
