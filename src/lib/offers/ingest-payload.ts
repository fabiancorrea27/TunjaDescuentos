import { z } from "zod";

import { offerTypeSchema } from "@/lib/offers/vocabulary";
import contract from "../../../scraper/ingest-contract.json";

const limits = contract.maxLength;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");

// An Instagram shortcode is the post identity: [A-Za-z0-9_-]. It has to be
// constrained here because the value becomes the row's primary key, a URL path
// segment and a sitemap <loc>, and the sitemap serializer does not XML-escape
// what it is given.
const shortcode = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/, "expected an Instagram shortcode");

// The url is rendered as the public "Ver publicación" link, so it has to be a
// web link: a bare parse check also accepts javascript:, data: and ftp:.
const webUrl = z.url({ protocol: /^https?$/ });

// An Instagram handle is at most 30 characters; 64 leaves room for a future
// change without letting the field be an unbounded string.
const username = z.string().min(1).max(64);

// extract.py sets this from a fixed set of signal patterns (`sorted(signals)`),
// so a real run carries a handful of short names. The array was unbounded,
// which made it the one field with no ceiling at all.
const signals = z.array(z.string().min(1).max(64)).max(32);

// What extract.py writes, one entry per offer. `evidence` is required on
// purpose: an ingested offer has to say which post and which signals produced
// it, or a reviewer cannot tell a real deal from a false positive.
//
// `needsReview` says the extraction could not finish the offer by itself: it
// still enters the queue, marked so the moderator knows it is a draft.
//
// The length limits come from scraper/ingest-contract.json, which extract.py
// truncates to as well: a field the scraper trims to 90 cannot be rejected here
// for exceeding 120, because there is no second number to disagree with.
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

// A bounded array: the token is the only thing in front of this route, so one
// leaked token should not turn a single request into tens of thousands of
// sequential queries. A run is a few posts per account, so 200 is generous.
export const ingestPayload = z.object({
  offers: z.array(ingestOffer).max(200),
});

export type IngestPayload = z.infer<typeof ingestPayload>;

// Shortcode is the identity of a post, and the database enforces it with a
// unique index. A payload that repeats one cannot be replayed safely, so it is
// rejected as a whole instead of keeping whichever copy arrived first.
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
