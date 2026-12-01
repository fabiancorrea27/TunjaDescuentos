import { describe, expect, it, vi } from "vitest";

const findMany = vi.fn();
const update = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: { offer: { findMany, update } },
}));

const { getPendingOffers, setOfferModeration } = await import(
  "@/lib/moderation/queue"
);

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
        source: "instagram",
        publishedAt: new Date("2026-11-06T00:00:00.000Z"),
        validFrom: new Date("2026-11-01T00:00:00.000Z"),
        validTo: new Date("2026-11-30T00:00:00.000Z"),
        restaurant: { name: "Wok" },
      },
    ]);

    expect(await getPendingOffers()).toEqual([
      {
        id: "WOKBebida-0",
        title: "Bebida gratis",
        description: "Con tu menú",
        restaurantName: "Wok",
        source: "instagram",
        publishedAt: "2026-11-06",
        validFrom: "2026-11-01",
        validTo: "2026-11-30",
      },
    ]);
  });
});

describe("setOfferModeration", () => {
  it("records who decided and when", async () => {
    update.mockResolvedValue({});

    await setOfferModeration("WOKBebida-0", "approved", "admin@example.com");

    expect(update).toHaveBeenCalledWith({
      where: { id: "WOKBebida-0" },
      data: {
        moderation: "approved",
        reviewedBy: "admin@example.com",
        reviewedAt: expect.any(Date),
      },
    });
  });
});
