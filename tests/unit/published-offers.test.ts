import { beforeEach, describe, expect, it, vi } from "vitest";

const findMany = vi.fn();
const findUnique = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: { offer: { findMany, findUnique } },
}));

const { getOfferForEdit, getPublishedOffers, getWithdrawnOffers } =
  await import("@/lib/moderation/published");

const row = {
  id: "WOKBebida-0",
  restaurantId: "wok-andino",
  title: "Bebida gratis con el wok",
  description: "Un wok y una bebida al mismo precio.",
  conditions: "Solo en el local.",
  value: "Gratis",
  validFrom: new Date("2026-11-02T00:00:00Z"),
  validTo: new Date("2026-11-15T00:00:00Z"),
  restaurant: {
    name: "Wok Tunja",
    cityId: "tunja",
    city: { name: "Tunja" },
  },
};

beforeEach(() => {
  findMany.mockReset();
  findUnique.mockReset();
});

describe("getPublishedOffers", () => {
  it("asks only for what is approved, soonest deadline first", async () => {
    findMany.mockResolvedValue([]);

    await getPublishedOffers();

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { moderation: "approved" },
        orderBy: [{ validTo: "asc" }, { id: "asc" }],
      }),
    );
  });

  it("turns the stored dates into the day the page shows", async () => {
    findMany.mockResolvedValue([row]);

    expect(await getPublishedOffers()).toEqual([
      {
        id: "WOKBebida-0",
        restaurantId: "wok-andino",
        title: "Bebida gratis con el wok",
        description: "Un wok y una bebida al mismo precio.",
        conditions: "Solo en el local.",
        value: "Gratis",
        restaurantName: "Wok Tunja",
        cityId: "tunja",
        cityName: "Tunja",
        validFrom: "2026-11-02",
        validTo: "2026-11-15",
      },
    ]);
  });
});

describe("getWithdrawnOffers", () => {
  it("asks only for what was taken out of the catalogue", async () => {
    findMany.mockResolvedValue([]);

    await getWithdrawnOffers();

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { moderation: "withdrawn" } }),
    );
  });
});

describe("getOfferForEdit", () => {
  it("brings the state along, so the panel knows what it is editing", async () => {
    findUnique.mockResolvedValue({ ...row, moderation: "withdrawn" });

    expect(await getOfferForEdit("WOKBebida-0")).toMatchObject({
      id: "WOKBebida-0",
      moderation: "withdrawn",
      validTo: "2026-11-15",
    });
  });

  it("answers null for an id that is not there, instead of throwing", async () => {
    findUnique.mockResolvedValue(null);

    expect(await getOfferForEdit("nope")).toBeNull();
  });
});
