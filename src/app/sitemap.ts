import type { MetadataRoute } from "next";

import { getAllOffers, getRestaurants } from "@/lib/offers/repository";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const today = new Date();

  const paths = [
    "/",
    "/semana",
    "/restaurantes",
    ...getRestaurants(today).map(
      (restaurant) => `/restaurantes/${restaurant.id}`,
    ),
    ...getAllOffers(today).map((offer) => `/oferta/${offer.id}`),
  ];

  return paths.map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: today,
    changeFrequency: "daily",
    priority: path === "/" ? 1 : 0.6,
  }));
}
