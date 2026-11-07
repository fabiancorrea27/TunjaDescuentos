import { describe, expect, it } from "vitest";

import { getOfferById } from "@/lib/offers/repository";

const today = new Date("2026-11-06T12:00:00Z");

describe("getOfferById", () => {
  it("returns the offer with its restaurant and status", () => {
    const offer = getOfferById("DbMD3a-Bh_J-0", today);

    expect(offer?.restaurant.name).toBe("Papá Pa'ay");
    expect(offer?.status).toBe("active");
  });

  it("returns undefined for an unknown id", () => {
    expect(getOfferById("no-existe", today)).toBeUndefined();
  });
});
