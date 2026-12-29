import { z } from "zod";

import { dateKeyInBogota } from "@/lib/dates";

import type { OfferStatus } from "./vocabulary";
import { moderationStateSchema, offerSourceSchema, offerTypeSchema } from "./vocabulary";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");

export const restaurantSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  account: z.string().min(1).nullable(),
  category: z.string().min(1),
  cityId: z.string().min(1).default("tunja"),
  // Defaulted so the fixture catalogue, which predates the neighbourhood column,
  // keeps parsing without a value on every row.
  neighbourhood: z.string().nullable().default(null),
  zone: z.string().nullable(),
  followers: z.number().int().nullable(),
  // Defaulted so the fixture catalogue, which carries only live restaurants,
  // keeps parsing without repeating the field on every row.
  archivedAt: z.string().nullable().default(null),
});

export const offerSchema = z.object({
  id: z.string().min(1),
  restaurantId: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  conditions: z.string().min(1),
  type: offerTypeSchema,
  value: z.string().min(1),
  validFrom: dateSchema,
  validTo: dateSchema,
  publishedAt: dateSchema,
  shortcode: z.string().min(1).nullable(),
  url: z.url().nullable(),
  confidence: z.number().min(0).max(1),
  source: offerSourceSchema,
  moderation: moderationStateSchema,
});

export const catalogSchema = z.object({
  restaurants: z.array(restaurantSchema),
  offers: z.array(offerSchema),
});

const DAY_MS = 86_400_000;
const EXPIRING_DAYS = 7;
export const WEEK_WINDOW_DAYS = 7;

function toDayNumber(value: string): number {
  const [year, month, day] = value.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function currentDay(today: Date): number {
  return toDayNumber(dateKeyInBogota(today));
}

export function daysLeft(validTo: string, today: Date): number {
  return Math.floor((toDayNumber(validTo) - currentDay(today)) / DAY_MS);
}

export function getOfferStatus(
  validFrom: string,
  validTo: string,
  today: Date,
): OfferStatus {
  const current = currentDay(today);

  if (current < toDayNumber(validFrom)) {
    return "scheduled";
  }

  if (current > toDayNumber(validTo)) {
    return "expired";
  }

  return daysLeft(validTo, today) <= EXPIRING_DAYS ? "expiring" : "active";
}

export function startsWithinDays(
  validFrom: string,
  today: Date,
  days: number,
): boolean {
  const start = toDayNumber(validFrom);
  const current = currentDay(today);
  return start >= current && start <= current + days * DAY_MS;
}

export type OfferFilters = {
  category?: string;
  zone?: string;
};

export type FilterOption = {
  value: string;
  label: string;
};

export type FilterOptions = {
  categories: string[];
  zones: FilterOption[];
};

const filterValueSchema = z.string().trim().min(1);

function firstValue(value: string | string[] | undefined): unknown {
  return Array.isArray(value) ? value[0] : value;
}

function parseKnownValue(
  value: unknown,
  known: readonly string[],
): string | undefined {
  const parsed = filterValueSchema.safeParse(value);
  return parsed.success && known.includes(parsed.data)
    ? parsed.data
    : undefined;
}

export function parseOfferFilters(
  params: Record<string, string | string[] | undefined>,
  options: FilterOptions,
): OfferFilters {
  const category = parseKnownValue(
    firstValue(params.categoria),
    options.categories,
  );
  const zone = parseKnownValue(
    firstValue(params.zona),
    options.zones.map((option) => option.value),
  );

  return {
    ...(category === undefined ? {} : { category }),
    ...(zone === undefined ? {} : { zone }),
  };
}
