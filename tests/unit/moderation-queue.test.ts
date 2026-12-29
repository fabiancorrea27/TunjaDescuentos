import { describe, expect, it, vi, beforeEach } from "vitest";

const findMany = vi.fn();
const findUniqueOrThrow = vi.fn();
const update = vi.fn();
const create = vi.fn();

const tx = { offer: { findUniqueOrThrow, update }, auditLog: { create } };

vi.mock("@/lib/db", () => ({
  prisma: {
    offer: { findMany },
    $transaction: (run: (client: unknown) => Promise<unknown>) => run(tx),
  },
}));

const { getPendingOffers, setOfferModeration } = await import(
  "@/lib/moderation/queue"
);

const actor = { id: "user-1", email: "admin@example.com" };

describe("getPendingOffers", () => {
  it("asks only for the pending queue, oldest first", async () => {
    findMany.mockResolvedValue([]);

    await getPendingOffers();

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { moderation: "pending" },
        orderBy: [{ publishedAt: "asc" }, { id: "asc" }],
      }),
    );
  });

  it("maps the row to day strings and flattens the restaurant name", async () => {
    findMany.mockResolvedValue([
      {
        id: "WOKBebida-0",
        title: "Bebida gratis",
        description: "Con tu menú",
        conditions: "En el local",
        contact: null,
        value: "Bebida gratis",
        confidence: 0.8,
        needsReview: false,
        source: "instagram",
        publishedAt: new Date("2026-11-06T00:00:00.000Z"),
        validFrom: new Date("2026-11-01T00:00:00.000Z"),
        validTo: new Date("2026-11-30T00:00:00.000Z"),
        restaurant: {
          name: "Wok",
          cityId: "tunja",
          city: { name: "Tunja" },
        },
      },
    ]);

    expect(await getPendingOffers()).toEqual([
      {
        id: "WOKBebida-0",
        title: "Bebida gratis",
        description: "Con tu menú",
        conditions: "En el local",
        contact: null,
        value: "Bebida gratis",
        restaurantName: "Wok",
        cityId: "tunja",
        cityName: "Tunja",
        source: "instagram",
        publishedAt: "2026-11-06",
        validFrom: "2026-11-01",
        validTo: "2026-11-30",
        confidence: 0.8,
        needsReview: false,
      },
    ]);
  });
});

describe("setOfferModeration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    update.mockResolvedValue({});
    create.mockResolvedValue({});
    findUniqueOrThrow.mockResolvedValue({
      moderation: "pending",
      reviewedBy: null,
      reviewedAt: null,
      restaurant: { cityId: "tunja" },
    });
  });

  it("records who decided and when", async () => {
    await setOfferModeration("WOKBebida-0", "approved", actor);

    expect(update).toHaveBeenCalledWith({
      where: { id: "WOKBebida-0" },
      data: {
        moderation: "approved",
        reviewedBy: "admin@example.com",
        reviewedAt: expect.any(Date),
      },
    });
  });

  it("leaves an audit entry with the state before and after", async () => {
    await setOfferModeration("WOKBebida-0", "rejected", actor);

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        userEmail: "admin@example.com",
        action: "reject",
        entity: "offer",
        entityId: "WOKBebida-0",
        cityId: "tunja",
        before: { moderation: "pending", reviewedBy: null, reviewedAt: null },
        after: expect.objectContaining({ moderation: "rejected" }),
      }),
    });
  });

  it("names an approval as approve, not reject", async () => {
    await setOfferModeration("WOKBebida-0", "approved", actor);

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "approve" }),
    });
  });

  it("does not write the audit row when the update fails", async () => {
    update.mockRejectedValue(new Error("database down"));

    await expect(
      setOfferModeration("WOKBebida-0", "approved", actor),
    ).rejects.toThrow("database down");

    expect(create).not.toHaveBeenCalled();
  });
});
