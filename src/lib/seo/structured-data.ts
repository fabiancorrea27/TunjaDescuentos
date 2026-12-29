import type { OfferWithRestaurant, Restaurant } from "@/lib/offers/types";
import { siteDescription, siteName, siteUrl } from "@/lib/site";

export type JsonLd = Record<string, unknown>;

const CONTEXT = "https://schema.org";

function restaurantNode(restaurant: Restaurant): JsonLd {
  // The neighbourhood is the real place for local search ("Maldonado, Tunja");
  // the zone is only the filter bucket, so it stands in for older rows.
  const area =
    restaurant.neighbourhoodLabel ??
    restaurant.zoneLabel ??
    restaurant.zone;
  return {
    "@type": "Restaurant",
    name: restaurant.name,
    url: `${siteUrl}/${restaurant.cityId}/restaurantes/${restaurant.id}`,
    servesCuisine: restaurant.category,
    ...(restaurant.account === null
      ? {}
      : { sameAs: [`https://www.instagram.com/${restaurant.account}/`] }),
    address: {
      "@type": "PostalAddress",
      addressLocality: restaurant.cityName,
      addressRegion: restaurant.cityDepartment,
      addressCountry: "CO",
    },
    ...(area === null ? {} : { areaServed: area }),
  };
}

export function buildWebSiteJsonLd(): JsonLd {
  return {
    "@context": CONTEXT,
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: siteName,
    alternateName: "Ofertas y descuentos de restaurantes en Colombia",
    url: `${siteUrl}/`,
    description: siteDescription,
    inLanguage: "es-CO",
  };
}

export function buildRestaurantJsonLd(restaurant: Restaurant): JsonLd {
  return { "@context": CONTEXT, ...restaurantNode(restaurant) };
}

export function buildOfferJsonLd(offer: OfferWithRestaurant): JsonLd {
  return {
    "@context": CONTEXT,
    "@type": "Offer",
    name: offer.title,
    description: offer.description,
    url: `${siteUrl}/${offer.restaurant.cityId}/oferta/${offer.id}`,
    validFrom: offer.validFrom,
    validThrough: offer.validTo,
    seller: restaurantNode(offer.restaurant),
  };
}

export function buildItemListJsonLd(
  items: Array<{ name: string; path: string }>,
): JsonLd {
  return {
    "@context": CONTEXT,
    "@type": "ItemList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: `${siteUrl}${item.path}`,
    })),
  };
}

export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
