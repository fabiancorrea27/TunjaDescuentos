export type OfferType = "discount" | "two_for_one" | "combo" | "freebie";

export type OfferSource = "instagram" | "form";

export type ModerationState =
  | "pending"
  | "approved"
  | "rejected"
  | "withdrawn";

export type OfferStatus = "scheduled" | "active" | "expiring" | "expired";

export type Restaurant = {
  id: string;
  name: string;
  account: string | null;
  category: string;
  zone: string | null;
  followers: number | null;
};

export type Offer = {
  id: string;
  restaurantId: string;
  title: string;
  description: string;
  conditions: string;
  type: OfferType;
  value: string;
  validFrom: string;
  validTo: string;
  publishedAt: string;
  shortcode: string | null;
  url: string | null;
  confidence: number;
  source: OfferSource;
  moderation: ModerationState;
};

export type OfferWithRestaurant = Offer & {
  restaurant: Restaurant;
  status: OfferStatus;
};

export type RestaurantSummary = Restaurant & {
  activeOffers: number;
};

export type Catalog = {
  restaurants: Restaurant[];
  offers: Offer[];
};
