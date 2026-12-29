import { describe, expect, it, vi, beforeEach } from "vitest";

const findUniqueRestaurant = vi.fn();
const findUniqueOffer = vi.fn();
const offerCreate = vi.fn();
const offerUpdate = vi.fn();
const offerUpsert = vi.fn();
const auditCreate = vi.fn();
const transaction = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: {
    restaurant: { findUnique: findUniqueRestaurant },
    offer: {
      findUnique: findUniqueOffer,
      create: offerCreate,
      update: offerUpdate,
      upsert: offerUpsert,
    },
    auditLog: { create: auditCreate },
    $transaction: transaction,
  },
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

// The row shape the ingest path reads back before deciding.
function approvedRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "DgMEih_MyXH-0",
    moderation: "approved",
    restaurantId: "tiger-food",
    title: offer.title,
    description: offer.description,
    conditions: offer.conditions,
    type: offer.type,
    value: offer.value,
    url: offer.url,
    validFrom: new Date("2026-11-26T00:00:00.000Z"),
    validTo: new Date("2026-11-27T00:00:00.000Z"),
    ...overrides,
  };
}

describe("ingestOffers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findUniqueRestaurant.mockResolvedValue({ id: "tiger-food", cityId: "tunja" });
    findUniqueOffer.mockResolvedValue(null);
    offerCreate.mockResolvedValue({});
    offerUpdate.mockResolvedValue({});
    offerUpsert.mockResolvedValue({});
    auditCreate.mockResolvedValue({});
    transaction.mockImplementation(async (run: (tx: unknown) => unknown) =>
      run({
        offer: { update: offerUpdate },
        auditLog: { create: auditCreate },
      }),
    );
  });

  it("keys a new offer on its shortcode, not on the title or the dates", async () => {
    await ingestOffers([offer]);

    expect(offerCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ shortcode: "DgMEih_MyXH" }),
      }),
    );
    expect(findUniqueOffer).toHaveBeenCalledWith(
      expect.objectContaining({ where: { shortcode: "DgMEih_MyXH" } }),
    );
  });

  it("enters the offer as pending, so it still needs a person", async () => {
    await ingestOffers([offer]);

    expect(offerCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ moderation: "pending" }),
      }),
    );
  });

  it("derives the id from the shortcode and stamps the source", async () => {
    await ingestOffers([offer]);

    expect(offerCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          id: "DgMEih_MyXH-0",
          shortcode: "DgMEih_MyXH",
          moderation: "pending",
          source: "instagram",
        }),
      }),
    );
  });

  it("does not reset a decision already made when the run repeats unchanged", async () => {
    findUniqueOffer.mockResolvedValue(approvedRow());

    await ingestOffers([offer]);

    const data = offerUpdate.mock.calls[0][0].data;
    expect(data).not.toHaveProperty("moderation");
    expect(auditCreate).not.toHaveBeenCalled();
  });

  it("sends a changed offer back to the queue instead of publishing it", async () => {
    findUniqueOffer.mockResolvedValue(approvedRow());

    await ingestOffers([incoming({ title: "2x1 en hamburguesas, hoy" })]);

    const { data } = offerUpdate.mock.calls[0][0];
    expect(data).toMatchObject({
      title: "2x1 en hamburguesas, hoy",
      moderation: "pending",
      reviewedBy: null,
      reviewedAt: null,
    });
  });

  it("records the rewrite in the audit log, so it is not attributed to the old reviewer", async () => {
    findUniqueOffer.mockResolvedValue(approvedRow());

    await ingestOffers([incoming({ title: "2x1 en hamburguesas, hoy" })]);

    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "edit",
          entity: "offer",
          entityId: "DgMEih_MyXH-0",
          cityId: "tunja",
        }),
      }),
    );
  });

  it("treats a new restaurant as a published change, because the card moves", async () => {
    findUniqueOffer.mockResolvedValue(
      approvedRow({ restaurantId: "otro-restaurante" }),
    );

    await ingestOffers([offer]);

    expect(offerUpdate.mock.calls[0][0].data).toMatchObject({
      moderation: "pending",
      reviewedBy: null,
    });
  });

  it("leaves an unapproved row editable by the scraper", async () => {
    findUniqueOffer.mockResolvedValue(approvedRow({ moderation: "pending" }));

    await ingestOffers([incoming({ title: "Otra cosa" })]);

    const { data } = offerUpdate.mock.calls[0][0];
    expect(data.title).toBe("Otra cosa");
    expect(data).not.toHaveProperty("moderation");
    expect(auditCreate).not.toHaveBeenCalled();
  });

  it("keeps the shortcode and the confidence the extraction produced", async () => {
    await ingestOffers([offer]);

    const created = offerCreate.mock.calls[0][0].data;
    expect(created.shortcode).toBe("DgMEih_MyXH");
    expect(created.confidence).toBe(0.75);
    expect(created.source).toBe("instagram");
  });

  it("carries the draft flag, so the queue can tell a draft apart", async () => {
    await ingestOffers([{ ...offer, needsReview: true }]);

    expect(offerCreate.mock.calls[0][0].data.needsReview).toBe(true);
  });

  it("matches the restaurant by its Instagram account, ignoring archived or unapproved ones", async () => {
    await ingestOffers([offer]);

    expect(findUniqueRestaurant).toHaveBeenCalledWith({
      where: {
        account: "tiger_food_colombia",
        archivedAt: null,
        moderation: "approved",
        city: { archivedAt: null },
      },
      select: { id: true, cityId: true },
    });
  });

  // The archive is what makes the account stop being written to, so the lookup
  // has to be blind to it, or the scraper would keep creating offers nobody can
  // read.
  it("treats an archived restaurant as an account nobody added", async () => {
    findUniqueRestaurant.mockResolvedValue(null);

    const result = await ingestOffers([offer]);

    expect(result.unknownAccounts).toEqual(["tiger_food_colombia"]);
    expect(offerCreate).not.toHaveBeenCalled();
  });

  it("rejects an offer from an account nobody added, instead of inventing one", async () => {
    findUniqueRestaurant.mockResolvedValue(null);

    const result = await ingestOffers([offer]);

    expect(result).toEqual({
      accepted: 0,
      updated: 0,
      conflicts: 0,
      rejected: 1,
      unknownAccounts: ["tiger_food_colombia"],
    });
    expect(offerCreate).not.toHaveBeenCalled();
    expect(offerUpdate).not.toHaveBeenCalled();
  });

  it("counts both sides of a mixed run", async () => {
    findUniqueRestaurant
      .mockResolvedValueOnce({ id: "tiger-food", cityId: "tunja" })
      .mockResolvedValueOnce(null);

    const result = await ingestOffers([
      offer,
      { ...offer, shortcode: "OTHER", username: "desconocido" },
    ]);

    expect(result).toEqual({
      accepted: 1,
      updated: 0,
      conflicts: 0,
      rejected: 1,
      unknownAccounts: ["desconocido"],
    });
  });

  it("stores the dates at UTC midnight so the day cannot shift", async () => {
    await ingestOffers([offer]);

    const created = offerCreate.mock.calls[0][0].data;
    expect(created.validFrom.toISOString()).toBe("2026-11-26T00:00:00.000Z");
    expect(created.validTo.toISOString()).toBe("2026-11-27T00:00:00.000Z");
  });
});

// The token is the only thing in front of the route, so the payload shape is a
// boundary too.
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

  // The shortcode becomes the primary key, a URL path segment and a sitemap
  // <loc>, and the sitemap serializer does not XML-escape it.
  it.each([
    ["a closing loc tag", "x</loc></url><url><loc>https://evil.example/x"],
    ["an ampersand", "promo&deals"],
    ["an angle bracket", "a<b"],
    ["a slash", "a/b"],
    ["a percent escape", "%2e%2e"],
    ["a space", "a b"],
  ])("rejects a shortcode containing %s", (_label, value) => {
    const result = ingestPayload.safeParse({
      offers: [{ ...offer, shortcode: value }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects a shortcode that is too long", () => {
    const result = ingestPayload.safeParse({
      offers: [{ ...offer, shortcode: "a".repeat(65) }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects the same unsafe value in the evidence copy", () => {
    const result = ingestPayload.safeParse({
      offers: [
        {
          ...offer,
          evidence: { ...offer.evidence, shortcode: "<x>" },
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  // The url is rendered as the public "Ver publicación" link.
  it.each(["javascript:alert(1)", "data:text/html,<script>x</script>", "ftp://x/y"])(
    "rejects the non-web url %s",
    (value) => {
      const result = ingestPayload.safeParse({
        offers: [{ ...offer, url: value }],
      });

      expect(result.success).toBe(false);
    },
  );

  it("still accepts a normal Instagram url", () => {
    expect(ingestPayload.safeParse({ offers: [offer] }).success).toBe(true);
  });

  // The array cap bounds how many offers arrive, not how large each one is.
  // These three fields were the only ones with no ceiling at all.
  it("rejects an oversized username", () => {
    const result = ingestPayload.safeParse({
      offers: [{ ...offer, username: "u".repeat(65) }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects an oversized signal name", () => {
    const result = ingestPayload.safeParse({
      offers: [
        {
          ...offer,
          evidence: { ...offer.evidence, signals: ["s".repeat(65)] },
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("rejects more signals than a caption can carry", () => {
    const result = ingestPayload.safeParse({
      offers: [
        {
          ...offer,
          evidence: {
            ...offer.evidence,
            signals: Array.from({ length: 33 }, (_, i) => `s${i}`),
          },
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("accepts what the extraction actually writes: a handle and a few signals", () => {
    // extract.py takes the username from the captured post and the signals from
    // a fixed set of patterns, so neither can approach these bounds.
    const result = ingestPayload.safeParse({
      offers: [
        {
          ...offer,
          username: "tiger_food_colombia",
          evidence: {
            ...offer.evidence,
            signals: ["2x1", "gratis", "cortesia", "promocion", "urgencia"],
          },
        },
      ],
    });

    expect(result.success).toBe(true);
  });
});

function incoming(overrides: Partial<typeof offer> = {}): typeof offer {
  return { ...offer, ...overrides };
}
