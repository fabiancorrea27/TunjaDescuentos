import type { OfferWithRestaurant, Restaurant } from "@/lib/offers/types";
import { siteUrl } from "@/lib/site";

export type JsonLd = Record<string, unknown>;

const CONTEXT = "https://schema.org";

function restaurantNode(restaurant: Restaurant): JsonLd {
  return {
    "@type": "Restaurant",
    name: restaurant.name,
    url: `${siteUrl}/restaurantes/${restaurant.id}`,
    servesCuisine: restaurant.category,
    ...(restaurant.account === null
      ? {}
      : { sameAs: [`https://www.instagram.com/${restaurant.account}/`] }),
    address: {
      "@type": "PostalAddress",
      addressLocality: "Tunja",
      addressCountry: "CO",
    },
    ...(restaurant.zone === null ? {} : { areaServed: restaurant.zone }),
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
    url: `${siteUrl}/oferta/${offer.id}`,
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
