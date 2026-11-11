import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { offerReader } from "@/lib/offers/repository";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();

  const today = new Date();

  const paths = [
    "/",
    "/semana",
    "/restaurantes",
    ...(await offerReader.getRestaurants(today)).map(
      (restaurant) => `/restaurantes/${restaurant.id}`,
    ),
    ...(await offerReader.getAllOffers(today)).map(
      (offer) => `/oferta/${offer.id}`,
    ),
  ];

  return paths.map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: today,
    changeFrequency: "daily",
    priority: path === "/" ? 1 : 0.6,
  }));
}
