import { describe, expect, it } from "vitest";

import { fixtureCatalog } from "@/lib/offers/fixture";
import { InMemoryOfferRepository } from "@/lib/offers/in-memory-repository";

const today = new Date("2026-11-06T12:00:00Z");
const offerReader = new InMemoryOfferRepository(fixtureCatalog);

describe("getOfferById", () => {
  it("returns the offer with its restaurant and status", async () => {
    const offer = await offerReader.getOfferById(
      "tunja",
      "DbMD3a-Bh_J-0",
      today,
    );

    expect(offer?.restaurant.name).toBe("Parrilla de Prueba");
    expect(offer?.status).toBe("active");
  });

  it("returns undefined for an unknown id", async () => {
    expect(
      await offerReader.getOfferById("tunja", "no-existe", today),
    ).toBeUndefined();
  });

  it("does not return an offer from another city", async () => {
    expect(
      await offerReader.getOfferById("bogota", "DbMD3a-Bh_J-0", today),
    ).toBeUndefined();
  });
});
