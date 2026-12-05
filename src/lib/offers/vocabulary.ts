import { z } from "zod";

// The values crossing a boundary (database, form, scraper payload) live here once.
// Prisma keeps the authoritative list; this is the runtime copy the app and tests
// import, so adding a value is one edit.
export const offerTypes = ["discount", "two_for_one", "combo", "freebie"] as const;
export const offerSources = ["instagram", "form"] as const;
export const moderationStates = [
  "pending",
  "approved",
  "rejected",
  "withdrawn",
] as const;

export type OfferType = (typeof offerTypes)[number];

export type OfferSource = (typeof offerSources)[number];

export type ModerationState = (typeof moderationStates)[number];

export type OfferStatus = "scheduled" | "active" | "expiring" | "expired";

export const offerTypeSchema = z.enum(offerTypes);
export const offerSourceSchema = z.enum(offerSources);
export const moderationStateSchema = z.enum(moderationStates);
