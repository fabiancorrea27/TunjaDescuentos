import { describe, expect, it } from "vitest";

import { getActiveOffers, getOfferById } from "@/lib/offers/repository";
import {
  buildItemListJsonLd,
  buildOfferJsonLd,
  buildRestaurantJsonLd,
  serializeJsonLd,
} from "@/lib/seo/structured-data";

const today = new Date("2026-11-06T12:00:00Z");

describe("buildOfferJsonLd", () => {
  it("describes the offer with its validity window and seller", () => {
    const offer = getOfferById("DW99McJjokR-0", today);
    if (offer === undefined) throw new Error("fixture offer missing");

    const jsonLd = buildOfferJsonLd(offer);

    expect(jsonLd["@type"]).toBe("Offer");
    expect(jsonLd.validFrom).toBe("2026-10-20");
    expect(jsonLd.validThrough).toBe("2026-11-09");
    expect(jsonLd.url).toBe("http://localhost:3000/oferta/DW99McJjokR-0");
    expect(jsonLd.seller).toMatchObject({ "@type": "Restaurant" });
  });
});

describe("buildRestaurantJsonLd", () => {
  it("links the restaurant to its Instagram account and its zone", () => {
    const jsonLd = buildRestaurantJsonLd({
      id: "papas-burguer",
      name: "Papas Burguer",
      account: "papasburguertunja",
      category: "hamburguesas",
      zone: "UPTC",
      followers: null,
    });

    expect(jsonLd["@type"]).toBe("Restaurant");
    expect(jsonLd.sameAs).toEqual(["https://www.instagram.com/papasburguertunja/"]);
    expect(jsonLd.areaServed).toBe("UPTC");
  });

  it("leaves the area out when the restaurant has no zone", () => {
    const jsonLd = buildRestaurantJsonLd({
      id: "sin-zona",
      name: "Sin Zona",
      account: "sinzona",
      category: "cafetería",
      zone: null,
      followers: null,
    });

    expect(jsonLd).not.toHaveProperty("areaServed");
  });
});

describe("buildItemListJsonLd", () => {
  it("numbers the entries from one", () => {
    const offers = getActiveOffers(today);
    const jsonLd = buildItemListJsonLd(
      offers.map((offer) => ({
        name: offer.title,
        path: `/oferta/${offer.id}`,
      })),
    );

    const elements = jsonLd.itemListElement as Array<Record<string, unknown>>;

    expect(elements.map((element) => element.position)).toEqual([1, 2]);
    expect(elements[0]?.url).toBe("http://localhost:3000/oferta/DW99McJjokR-0");
  });
});

describe("serializeJsonLd", () => {
  it("escapes angle brackets so the script tag cannot be closed early", () => {
    const json = serializeJsonLd({
      "@type": "Thing",
      name: "</script><script>alert(1)</script>",
    });

    expect(json).not.toContain("</script>");
    expect(json).toContain("\\u003c/script>");
  });
});
