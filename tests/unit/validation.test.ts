import { describe, expect, it } from "vitest";

import { getOfferStatus } from "../../src/lib/offers/validation";

const today = new Date("2026-11-06T12:00:00Z");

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

  it("is expired before it starts, so it stays out of the listing", () => {
    expect(getOfferStatus("2026-11-10", "2026-11-20", today)).toBe("expired");
  });
});
