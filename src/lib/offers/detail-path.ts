export type DetailLookup =
  | { kind: "offer"; id: string }
  | { kind: "restaurant"; id: string };

const offerPattern = /^\/oferta\/([^/]+)\/?$/;
const restaurantPattern = /^\/restaurantes\/([^/]+)\/?$/;

export function parseDetailPath(pathname: string): DetailLookup | null {
  const offer = offerPattern.exec(pathname);
  if (offer !== null) {
    return { kind: "offer", id: decodeURIComponent(offer[1]) };
  }

  const restaurant = restaurantPattern.exec(pathname);
  if (restaurant !== null) {
    return { kind: "restaurant", id: decodeURIComponent(restaurant[1]) };
  }

  return null;
}
