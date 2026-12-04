import { describe, expect, it, vi, beforeEach } from "vitest";

const findUnique = vi.fn();
const upsert = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: { restaurant: { findUnique }, offer: { upsert } },
}));

const { ingestOffers } = await import("@/lib/offers/ingest");
const { ingestPayload } = await import("@/lib/offers/ingest-payload");

const offer = {
  username: "tiger_food_colombia",
  shortcode: "DgMEih_MyXH",
  url: "https://www.instagram.com/p/DgMEih_MyXH/",
  title: "2x1 en hamburguesas",
  description: "Dos hamburguesas por el precio de una",
  conditions: "Solo dos días",
  type: "two_for_one" as const,
  value: "2x1",
  validFrom: "2026-11-26",
  validTo: "2026-11-27",
  publishedAt: "2026-11-26",
  confidence: 0.75,
  needsReview: false,
  evidence: {
    shortcode: "DgMEih_MyXH",
    caption: "PROMOO 2x1",
    signals: ["2x1", "promo"],
  },
};

describe("ingestOffers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findUnique.mockResolvedValue({ id: "tiger-food" });
    upsert.mockResolvedValue({});
  });

  it("upserts on the shortcode, not on the title or the dates", async () => {
    await ingestOffers([offer]);

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { shortcode: "DgMEih_MyXH" } }),
    );
  });

  it("enters the offer as pending, so it still needs a person", async () => {
    await ingestOffers([offer]);

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ moderation: "pending" }),
      }),
    );
  });

  it("does not reset a decision already made when the run repeats", async () => {
    await ingestOffers([offer]);

    const update = upsert.mock.calls[0][0].update;
    expect(update).not.toHaveProperty("moderation");
  });

  it("keeps the shortcode and the confidence the extraction produced", async () => {
    await ingestOffers([offer]);

    const created = upsert.mock.calls[0][0].create;
    expect(created.shortcode).toBe("DgMEih_MyXH");
    expect(created.confidence).toBe(0.75);
    expect(created.source).toBe("instagram");
  });

  it("carries the draft flag, so the queue can tell a draft apart", async () => {
    await ingestOffers([{ ...offer, needsReview: true }]);

    expect(upsert.mock.calls[0][0].create.needsReview).toBe(true);
  });

  it("matches the restaurant by its Instagram account", async () => {
    await ingestOffers([offer]);

    expect(findUnique).toHaveBeenCalledWith({
      where: { account: "tiger_food_colombia" },
      select: { id: true },
    });
  });

  it("rejects an offer from an account nobody added, instead of inventing one", async () => {
    findUnique.mockResolvedValue(null);

    const result = await ingestOffers([offer]);

    expect(result).toEqual({ accepted: 0, rejected: 1 });
    expect(upsert).not.toHaveBeenCalled();
  });

  it("counts both sides of a mixed run", async () => {
    findUnique.mockResolvedValueOnce({ id: "tiger-food" }).mockResolvedValueOnce(null);

    const result = await ingestOffers([
      offer,
      { ...offer, shortcode: "OTHER", username: "desconocido" },
    ]);

    expect(result).toEqual({ accepted: 1, rejected: 1 });
  });

  it("stores the dates at UTC midnight so the day cannot shift", async () => {
    await ingestOffers([offer]);

    const created = upsert.mock.calls[0][0].create;
    expect(created.validFrom.toISOString()).toBe("2026-11-26T00:00:00.000Z");
    expect(created.validTo.toISOString()).toBe("2026-11-27T00:00:00.000Z");
  });
});

// The token is the only thing in front of the route, so the payload size is a
// boundary too: without a cap, one request becomes an unbounded loop of
// sequential queries.
describe("ingestPayload", () => {
  it("accepts a payload up to the cap", () => {
    const offers = Array.from({ length: 200 }, (_, index) => ({
      ...offer,
      shortcode: `SC${index}`,
    }));

    expect(ingestPayload.safeParse({ offers }).success).toBe(true);
  });

  it("rejects a payload one over the cap", () => {
    const offers = Array.from({ length: 201 }, (_, index) => ({
      ...offer,
      shortcode: `SC${index}`,
    }));

    expect(ingestPayload.safeParse({ offers }).success).toBe(false);
  });
});
