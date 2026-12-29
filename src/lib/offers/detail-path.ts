export type DetailLookup =
  | { kind: "offer"; cityId: string; id: string }
  | { kind: "restaurant"; cityId: string; id: string };

const offerPattern = /^\/([^/]+)\/oferta\/([^/]+)\/?$/;
const restaurantPattern = /^\/([^/]+)\/restaurantes\/([^/]+)\/?$/;

function segment(value: string): string {
  return decodeURIComponent(value);
}

export function parseDetailPath(pathname: string): DetailLookup | null {
  const offer = offerPattern.exec(pathname);
  if (offer !== null) {
    return {
      kind: "offer",
      cityId: segment(offer[1]),
      id: segment(offer[2]),
    };
  }

  const restaurant = restaurantPattern.exec(pathname);
  if (restaurant !== null) {
    return {
      kind: "restaurant",
      cityId: segment(restaurant[1]),
      id: segment(restaurant[2]),
    };
  }

  return null;
}
