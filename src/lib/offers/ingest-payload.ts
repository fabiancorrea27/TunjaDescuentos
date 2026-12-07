import { z } from "zod";

import { offerTypeSchema } from "@/lib/offers/vocabulary";
import contract from "@/lib/offers/ingest-contract.json";

const limits = contract.maxLength;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");

// The shortcode becomes the row's primary key, a URL path segment and a sitemap
// <loc>, which the serializer does not XML-escape, so it is constrained here.
const shortcode = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/, "expected an Instagram shortcode");

// Rendered as the public "Ver publicación" link: a bare parse check would also
// accept javascript:, data: and ftp:.
const webUrl = z.url({ protocol: /^https?$/ });

// An Instagram handle is at most 30 characters.
const username = z.string().min(1).max(64);

// extract.py takes these from a fixed set of patterns, so a real run carries a
// handful of short names.
const signals = z.array(z.string().min(1).max(64)).max(32);

// What extract.py writes. `evidence` is required so a reviewer can tell a real
// deal from a false positive. The length limits come from
// src/lib/offers/ingest-contract.json, which the scraper (its own repository)
// truncates to as well: it is the one file both sides copy.
export const ingestOffer = z.object({
  username,
  shortcode,
  url: webUrl,
  title: z.string().trim().min(1).max(limits.title),
  description: z.string().trim().min(1).max(limits.description),
  conditions: z.string().trim().min(1).max(limits.conditions),
  type: offerTypeSchema,
  value: z.string().trim().min(1).max(limits.value),
  validFrom: day,
  validTo: day,
  publishedAt: day,
  confidence: z.number().min(0).max(1),
  needsReview: z.boolean().default(false),
  evidence: z.object({
    shortcode,
    caption: z.string().max(limits.caption),
    signals,
  }),
});

export type IngestOffer = z.infer<typeof ingestOffer>;

// The token is the only thing in front of this route, so one leaked token must
// not turn a request into tens of thousands of sequential queries. A run is a
// few posts per account.
export const ingestPayload = z.object({
  offers: z.array(ingestOffer).max(200),
});

export type IngestPayload = z.infer<typeof ingestPayload>;

// The shortcode is unique in the database, so a payload that repeats one cannot
// be replayed safely and is rejected whole.
export function duplicateShortcodes(offers: readonly IngestOffer[]): string[] {
  const seen = new Set<string>();
  const repeated = new Set<string>();

  for (const offer of offers) {
    if (seen.has(offer.shortcode)) {
      repeated.add(offer.shortcode);
    }
    seen.add(offer.shortcode);
  }

  return [...repeated];
}
