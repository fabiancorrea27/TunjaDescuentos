import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { offerReader } from "@/lib/offers/repository";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();

  const today = new Date();

  // The serializer writes the entry url into a <loc> element with no XML
  // escaping, and the id comes from the database, so the segment is encoded
  // here: the sink can only trust what this file hands it.
  const segment = (value: string) => encodeURIComponent(value);

  const paths = [
    "/",
    "/semana",
    "/restaurantes",
    ...(await offerReader.getRestaurants(today)).map(
      (restaurant) => `/restaurantes/${segment(restaurant.id)}`,
    ),
    ...(await offerReader.getAllOffers(today)).map(
      (offer) => `/oferta/${segment(offer.id)}`,
    ),
  ];

  // No lastmod: the schema keeps no updated timestamp, so any date here is a
  // guess, and a date that changes on every request teaches crawlers to ignore it.
  return paths.map((path) => ({
    url: `${siteUrl}${path}`,
    changeFrequency: "daily",
    priority: path === "/" ? 1 : 0.6,
  }));
}
