import { describe, expect, it } from "vitest";

import { daysLeft, getOfferStatus } from "../../src/lib/offers/validation";

const today = new Date("2026-11-06T12:00:00Z");

describe("daysLeft", () => {
  it("counts whole days until the last valid day", () => {
    expect(daysLeft("2026-11-09", today)).toBe(3);
  });

  it("is zero on the last valid day", () => {
    expect(daysLeft("2026-11-06", today)).toBe(0);
  });

  it("is negative once the offer ended", () => {
    expect(daysLeft("2026-11-05", today)).toBe(-1);
  });
});

describe("getOfferStatus", () => {
  it("is active more than a week before it ends", () => {
    expect(getOfferStatus("2026-11-01", "2026-12-15", today)).toBe("active");
  });

  it("is expiring during the last week", () => {
    expect(getOfferStatus("2026-10-20", "2026-11-09", today)).toBe("expiring");
  });

  it("is expiring on its last day", () => {
    expect(getOfferStatus("2026-10-20", "2026-11-06", today)).toBe("expiring");
  });

  it("is expired the day after it ends", () => {
    expect(getOfferStatus("2026-11-01", "2026-11-05", today)).toBe("expired");
  });

  it("is scheduled before it starts, so it waits for its day", () => {
    expect(getOfferStatus("2026-11-10", "2026-11-20", today)).toBe("scheduled");
  });
});
