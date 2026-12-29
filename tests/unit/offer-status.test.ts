import { describe, expect, it } from "vitest";

import { dateKeyInBogota, formatDay, formatLongDate, formatLongDay } from "@/lib/dates";
import {
  offerStatusLabel,
  offerStatusTone,
} from "@/lib/offers/status";
import type {
  OfferStatus,
  OfferWithRestaurant,
} from "@/lib/offers/types";

function offerOn(validFrom: string, validTo: string): OfferWithRestaurant {
  return {
    id: "TEST-0",
    restaurantId: "tiger-food",
    title: "2x1 en cortes",
    description: "Dos cortes al precio de uno.",
    conditions: "Solo para dos personas.",
    type: "two_for_one",
    value: "2x1",
    validFrom,
    validTo,
    publishedAt: "2026-11-01",
    shortcode: null,
    url: null,
    confidence: 1,
    source: "form",
    moderation: "approved",
    status: "active",
    restaurant: {
      id: "tiger-food",
      name: "Tiger Food",
      account: null,
      category: "Comida asiática",
      cityId: "tunja",
      cityName: "Tunja",
      cityDepartment: "Boyacá",
      neighbourhood: null,
      neighbourhoodLabel: null,
      zone: "centro",
      zoneLabel: "Centro",
      followers: null,
      archivedAt: null,
    },
  };
}

describe("offerStatusLabel", () => {
  it("says when a scheduled offer starts", () => {
    expect(
      offerStatusLabel(
        { ...offerOn("2026-11-10", "2026-11-20"), status: "scheduled" },
        4,
      ),
    ).toBe(`Por empezar el ${formatDay("2026-11-10")}`);
  });

  it("says when it ends while it is running", () => {
    expect(offerStatusLabel(offerOn("2026-11-01", "2026-11-20"), 14)).toBe(
      `Vigente hasta el ${formatDay("2026-11-20")}`,
    );
  });

  it("counts the days when the offer is about to end", () => {
    expect(
      offerStatusLabel({ ...offerOn("2026-11-01", "2026-11-09"), status: "expiring" }, 3),
    ).toBe("Vence en 3 días");
  });

  it("says when it ended", () => {
    expect(
      offerStatusLabel({ ...offerOn("2026-10-01", "2026-10-30"), status: "expired" }, -7),
    ).toBe(`Venció el ${formatDay("2026-10-30")}`);
  });
});

describe("offerStatusTone", () => {
  it("marks only the expiring state as urgent", () => {
    const tones = (["scheduled", "active", "expiring", "expired"] as OfferStatus[]).map(
      offerStatusTone,
    );

    expect(tones).toEqual(["text-muted", "text-ink", "text-urgent", "text-muted"]);
  });
});

describe("formatDay", () => {
  it("writes the day in Spanish without shifting it to the previous day", () => {
    expect(formatDay("2026-11-06")).toBe("6 de noviembre");
  });

  it("keeps a first-of-month date on its first day", () => {
    expect(formatDay("2027-01-01")).toBe("1 de enero");
  });
});

describe("formatLongDay", () => {
  it("names the weekday too", () => {
    expect(formatLongDay("2026-11-06")).toBe("viernes, 6 de noviembre");
  });
});

describe("dateKeyInBogota", () => {
  it("uses the Bogotá calendar day during the local evening", () => {
    expect(dateKeyInBogota(new Date("2026-11-07T01:00:00Z"))).toBe(
      "2026-11-06",
    );
    expect(dateKeyInBogota(new Date("2026-11-07T05:00:00Z"))).toBe(
      "2026-11-07",
    );
  });
});

describe("formatLongDate", () => {
  it("writes an instant using the Bogotá calendar day", () => {
    expect(formatLongDate(new Date("2026-11-07T01:00:00Z"))).toBe(
      "viernes, 6 de noviembre",
    );
  });
});
