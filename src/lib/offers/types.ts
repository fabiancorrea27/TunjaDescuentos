import type {
  ModerationState,
  OfferSource,
  OfferStatus,
  OfferType,
} from "./vocabulary";

export type {
  ModerationState,
  OfferSource,
  OfferStatus,
  OfferType,
};

export type Restaurant = {
  id: string;
  name: string;
  account: string | null;
  category: string;
  cityId: string;
  cityName: string;
  cityDepartment: string;
  // The neighbourhood is what a card shows ("Maldonado"); zone is the filter
  // bucket. Both are slugs; the labels come from the curated city catalogue.
  neighbourhood: string | null;
  neighbourhoodLabel: string | null;
  zone: string | null;
  zoneLabel: string | null;
  followers: number | null;
  // Null for a live restaurant. The catalogue only ever carries live rows, so a
  // consumer never has to ask; the admin panel reads the column itself.
  archivedAt: string | null;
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
