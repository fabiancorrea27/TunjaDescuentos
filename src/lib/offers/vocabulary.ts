import { z } from "zod";

// The three values that cross a boundary — the database, the submission form and
// the scraper payload — are declared once here. Prisma keeps the authoritative
// list; these are the runtime copy both the app and the tests import, so adding
// a value is one edit rather than four.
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
