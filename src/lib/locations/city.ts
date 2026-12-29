import { cache } from "react";
import { notFound } from "next/navigation";

import type { CityRef } from "./catalog";
import { getPublicCities, getPublicCityBySlug } from "./repository";

export const getCachedPublicCity = cache((slug: string) =>
  getPublicCityBySlug(slug),
);

export const getCachedPublicCities = cache(() => getPublicCities());

export async function requireCity(slug: string): Promise<CityRef> {
  const city = await getCachedPublicCity(slug);
  if (city === null) {
    notFound();
  }
  return city;
}
