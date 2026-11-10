import { fixtureCatalog } from "./fixture";
import { InMemoryOfferRepository } from "./in-memory-repository";
import type { OfferReader } from "./offer-reader";

export type { OfferReader } from "./offer-reader";

export const offerReader: OfferReader = new InMemoryOfferRepository(
  fixtureCatalog,
);
