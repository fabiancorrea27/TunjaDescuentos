import { z } from "zod";

import type { OfferStatus } from "./types";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");

export const restaurantSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  account: z.string().min(1),
  category: z.string().min(1),
  zone: z.string().nullable(),
  followers: z.number().int().nullable(),
});

export const offerSchema = z.object({
  id: z.string().min(1),
  restaurantId: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  conditions: z.string().min(1),
  type: z.enum(["discount", "two_for_one", "combo", "freebie"]),
  value: z.string().min(1),
  validFrom: dateSchema,
  validTo: dateSchema,
  publishedAt: dateSchema,
  shortcode: z.string().min(1),
  url: z.url(),
  confidence: z.number().min(0).max(1),
  source: z.enum(["instagram", "form"]),
  moderation: z.enum(["pending", "approved", "rejected"]),
});

export const catalogSchema = z.object({
  restaurants: z.array(restaurantSchema),
  offers: z.array(offerSchema),
});

const DAY_MS = 86_400_000;
const EXPIRING_DAYS = 7;

function toUtcDay(value: string): number {
  const [year, month, day] = value.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function currentUtcDay(today: Date): number {
  return Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
}

export function getOfferStatus(
  validFrom: string,
  validTo: string,
  today: Date,
): OfferStatus {
  const current = currentUtcDay(today);

  if (current < toUtcDay(validFrom) || current > toUtcDay(validTo)) {
    return "expired";
  }

  const daysLeft = Math.floor((toUtcDay(validTo) - current) / DAY_MS);
  return daysLeft <= EXPIRING_DAYS ? "expiring" : "active";
}
