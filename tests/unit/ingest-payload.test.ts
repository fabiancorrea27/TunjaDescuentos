import { describe, expect, it } from "vitest";

import {
  duplicateShortcodes,
  ingestPayload,
  type IngestOffer,
} from "@/lib/offers/ingest-payload";
import contract from "@/lib/offers/ingest-contract.json";

const offer: IngestOffer = {
  username: "tiger_food_colombia",
  shortcode: "DgMEih_MyXH",
  url: "https://www.instagram.com/p/DgMEih_MyXH/",
  title: "2x1 en hamburguesas",
  description: "Dos por el precio de una",
  conditions: "Solo dos días",
  type: "two_for_one",
  value: "2x1",
  validFrom: "2026-11-26",
  validTo: "2026-11-27",
  publishedAt: "2026-11-26",
  confidence: 0.75,
  needsReview: false,
  evidence: {
    shortcode: "DgMEih_MyXH",
    caption: "PROMOO 2x1",
    signals: ["2x1"],
  },
};

describe("ingestPayload", () => {
  it("accepts what the extraction writes", () => {
    expect(ingestPayload.safeParse({ offers: [offer] }).success).toBe(true);
  });

  it("rejects an offer with no evidence", () => {
    const withoutEvidence = { ...offer, evidence: undefined };

    expect(ingestPayload.safeParse({ offers: [withoutEvidence] }).success).toBe(
      false,
    );
  });

  it("rejects a confidence outside 0 to 1", () => {
    const parsed = ingestPayload.safeParse({
      offers: [{ ...offer, confidence: 1.5 }],
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects a type the catalogue does not have", () => {
    const parsed = ingestPayload.safeParse({
      offers: [{ ...offer, type: "sorteo" }],
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects a date that is not YYYY-MM-DD", () => {
    const parsed = ingestPayload.safeParse({
      offers: [{ ...offer, validTo: "27/11/2026" }],
    });

    expect(parsed.success).toBe(false);
  });

  it("defaults needsReview to false when the extraction omits it", () => {
    const withoutFlag = { ...offer, needsReview: undefined };

    const parsed = ingestPayload.safeParse({ offers: [withoutFlag] });

    expect(parsed.success).toBe(true);
    expect(parsed.data?.offers[0].needsReview).toBe(false);
  });

  it("rejects a body that is not an object with offers", () => {
    expect(ingestPayload.safeParse({}).success).toBe(false);
    expect(ingestPayload.safeParse(null).success).toBe(false);
  });
});

describe("the contract shared with the scraper", () => {
  it("accepts a field exactly at the limit the scraper truncates to", () => {
    const atLimit = {
      ...offer,
      title: "t".repeat(contract.maxLength.title),
      description: "d".repeat(contract.maxLength.description),
      conditions: "c".repeat(contract.maxLength.conditions),
      value: "v".repeat(contract.maxLength.value),
      evidence: {
        ...offer.evidence,
        caption: "x".repeat(contract.maxLength.caption),
      },
    };

    expect(ingestPayload.safeParse({ offers: [atLimit] }).success).toBe(true);
  });

  it("keeps the numbers the scraper truncates to", () => {
    // The scraper now lives in its own repository, so these are no longer read
    // from a file it also reads. This is the guard: if either side changes a
    // limit, the copy here and the copy there disagree, and this test is the
    // only place that can notice until a delivery is rejected in production.
    expect(contract.maxLength.title).toBe(120);
    expect(contract.maxLength.description).toBe(400);
    expect(contract.maxLength.conditions).toBe(300);
    expect(contract.maxLength.value).toBe(80);
    expect(contract.maxLength.caption).toBe(2200);
  });
});

describe("duplicateShortcodes", () => {
  it("finds a shortcode repeated inside one payload", () => {
    expect(duplicateShortcodes([offer, { ...offer, title: "Otra" }])).toEqual([
      "DgMEih_MyXH",
    ]);
  });

  it("says nothing when every shortcode is unique", () => {
    expect(
      duplicateShortcodes([offer, { ...offer, shortcode: "OTHER" }]),
    ).toEqual([]);
  });

  it("names a shortcode once even when it appears three times", () => {
    expect(
      duplicateShortcodes([offer, offer, offer]),
    ).toEqual(["DgMEih_MyXH"]);
  });

  it("names every repeated shortcode in one payload", () => {
    const other = { ...offer, shortcode: "OTHER" };

    expect(
      duplicateShortcodes([offer, other, offer, other]),
    ).toEqual(["DgMEih_MyXH", "OTHER"]);
  });

  it("has nothing to say about an empty run", () => {
    expect(duplicateShortcodes([])).toEqual([]);
  });
});
