import { describe, expect, it } from "vitest";

import {
  daysLeft,
  getOfferStatus,
} from "../../src/lib/offers/validation";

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

  it("crosses a month boundary without losing a day", () => {
    expect(daysLeft("2026-12-02", today)).toBe(26);
  });

  it("crosses a year boundary without losing a day", () => {
    expect(daysLeft("2027-01-01", today)).toBe(56);
  });

  it("turns the day at Bogotá midnight, not UTC midnight", () => {
    const before = new Date("2026-11-07T04:59:59Z");
    const after = new Date("2026-11-07T05:00:00Z");

    expect(daysLeft("2026-11-09", before)).toBe(3);
    expect(daysLeft("2026-11-09", after)).toBe(2);
  });

  it("counts from the Bogotá day, even during the local evening", () => {
    const bogotaEvening = new Date("2026-11-06T20:00:00-05:00");

    expect(daysLeft("2026-11-08", bogotaEvening)).toBe(2);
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

  it("stops being scheduled on its first valid day", () => {
    expect(getOfferStatus("2026-11-06", "2026-11-20", today)).toBe("active");
  });

  it("counts the seventh day as expiring and the eighth as active", () => {
    expect(getOfferStatus("2026-10-01", "2026-11-13", today)).toBe("expiring");
    expect(getOfferStatus("2026-10-01", "2026-11-14", today)).toBe("active");
  });

  it("never calls a one-day offer active", () => {
    expect(getOfferStatus("2026-11-06", "2026-11-06", today)).toBe("expiring");
  });

  it("expires the day after its last day, never before", () => {
    expect(getOfferStatus("2026-11-01", "2026-11-06", today)).toBe("expiring");
    expect(getOfferStatus("2026-11-01", "2026-11-05", today)).toBe("expired");
  });
});
