import { describe, expect, it } from "vitest";

import { fixtureCatalog } from "@/lib/offers/fixture";
import { InMemoryOfferRepository } from "@/lib/offers/in-memory-repository";
import {
  buildItemListJsonLd,
  buildOfferJsonLd,
  buildRestaurantJsonLd,
  buildWebSiteJsonLd,
  serializeJsonLd,
} from "@/lib/seo/structured-data";
import { siteUrl } from "@/lib/site";

const today = new Date("2026-11-06T12:00:00Z");
const offerReader = new InMemoryOfferRepository(fixtureCatalog);

describe("buildWebSiteJsonLd", () => {
  it("describes the site in Spanish with the city in its alternate name", () => {
    const jsonLd = buildWebSiteJsonLd();

    expect(jsonLd).toMatchObject({
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "Ofertas Tunja",
      alternateName: "Ofertas de restaurantes en Tunja",
      url: `${siteUrl}/`,
      inLanguage: "es-CO",
    });
  });
});

describe("buildOfferJsonLd", () => {
  it("describes the offer with its validity window and seller", async () => {
    const offer = await offerReader.getOfferById("DW99McJjokR-0", today);
    if (offer === undefined) throw new Error("fixture offer missing");

    const jsonLd = buildOfferJsonLd(offer);

    expect(jsonLd["@type"]).toBe("Offer");
    expect(jsonLd.validFrom).toBe(offer.validFrom);
    expect(jsonLd.validThrough).toBe(offer.validTo);
    expect(jsonLd.url).toBe(`${siteUrl}/oferta/${offer.id}`);
    expect(jsonLd.seller).toMatchObject({ "@type": "Restaurant" });
  });
});

describe("buildRestaurantJsonLd", () => {
  it("links the restaurant to its Instagram account and its neighbourhood", () => {
    const jsonLd = buildRestaurantJsonLd({
      id: "papas-burguer",
      name: "Burger de Prueba",
      account: "papasburguerdemo",
      category: "hamburguesas",
      neighbourhood: "los-rosales",
      zone: "norte",
      followers: null,
      archivedAt: null,
    });

    expect(jsonLd["@type"]).toBe("Restaurant");
    expect(jsonLd.sameAs).toEqual([
      "https://www.instagram.com/papasburguerdemo/",
    ]);
    expect(jsonLd.areaServed).toBe("Los Rosales");
  });

  // A row saved before the neighbourhood column existed still has a zone, and
  // the area must not disappear for it.
  it("falls back to the zone when the neighbourhood is missing", () => {
    const jsonLd = buildRestaurantJsonLd({
      id: "solo-zona",
      name: "Solo Zona",
      account: null,
      category: "parrilla",
      neighbourhood: null,
      zone: "norte",
      followers: null,
      archivedAt: null,
    });

    expect(jsonLd.areaServed).toBe("norte");
  });

  it("leaves the area out when the restaurant has no place at all", () => {
    const jsonLd = buildRestaurantJsonLd({
      id: "sin-zona",
      name: "Sin Zona",
      account: "sinzona",
      category: "cafetería",
      neighbourhood: null,
      zone: null,
      followers: null,
      archivedAt: null,
    });

    expect(jsonLd).not.toHaveProperty("areaServed");
  });
});

describe("buildItemListJsonLd", () => {
  it("numbers the entries from one", async () => {
    const offers = await offerReader.getActiveOffers(today);
    const jsonLd = buildItemListJsonLd(
      offers.map((offer) => ({
        name: offer.title,
        path: `/oferta/${offer.id}`,
      })),
    );

    const elements = jsonLd.itemListElement as Array<Record<string, unknown>>;

    expect(elements.map((element) => element.position)).toEqual(
      offers.map((_, index) => index + 1),
    );
    expect(elements[0]?.url).toBe(`${siteUrl}/oferta/${offers[0]?.id}`);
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
