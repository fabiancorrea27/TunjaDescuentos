// A single place for what the public catalogue is allowed to show. The proxy
// existence check and the read repository both use these filters so a city,
// restaurant or offer cannot be public in one path and hidden in the other.
export const publicRestaurantFilter = {
  moderation: "approved",
  archivedAt: null,
  city: { archivedAt: null },
} as const;

export const publicOfferFilter = {
  moderation: "approved",
  restaurant: publicRestaurantFilter,
} as const;
