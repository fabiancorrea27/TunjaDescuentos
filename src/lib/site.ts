import { env } from "./env";

export const siteUrl = env.NEXT_PUBLIC_SITE_URL;

export const siteName = "MordisCO";

export const siteDescription =
  "Ofertas y descuentos de restaurantes en Colombia, actualizados desde Instagram.";

export function cityDescription(city: { name: string }): string {
  return `Ofertas y descuentos de restaurantes en ${city.name}, actualizados desde Instagram.`;
}

export { cityPath } from "./urls";
