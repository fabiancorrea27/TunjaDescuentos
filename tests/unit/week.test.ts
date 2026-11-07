import { describe, expect, it } from "vitest";

import { getActiveOffers, getUpcomingOffers } from "@/lib/offers/repository";
import { WEEK_WINDOW_DAYS, startsWithinDays } from "@/lib/offers/validation";

const today = new Date("2026-11-06T12:00:00Z");

describe("startsWithinDays", () => {
  it("takes an offer that starts today", () => {
    expect(startsWithinDays("2026-11-06", today, WEEK_WINDOW_DAYS)).toBe(true);
  });

  it("takes an offer on the last day of the window", () => {
    expect(startsWithinDays("2026-11-13", today, WEEK_WINDOW_DAYS)).toBe(true);
  });

  it("leaves out the day after the window", () => {
    expect(startsWithinDays("2026-11-14", today, WEEK_WINDOW_DAYS)).toBe(false);
  });

  it("leaves out an offer that already started", () => {
    expect(startsWithinDays("2026-11-05", today, WEEK_WINDOW_DAYS)).toBe(false);
  });
});

describe("getUpcomingOffers", () => {
  it("leaves out the offers already running today", () => {
    expect(getActiveOffers(today)).toHaveLength(2);
    expect(getUpcomingOffers(today)).toHaveLength(0);
  });
});
