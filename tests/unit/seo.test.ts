import { describe, expect, it, vi } from "vitest";

import sitemap from "@/app/sitemap";
import { offerReader } from "@/lib/offers/repository";

vi.mock("@/lib/offers/repository", async () => {
  const [{ fixtureCatalog }, { InMemoryOfferRepository }] = await Promise.all([
    import("@/lib/offers/fixture"),
    import("@/lib/offers/in-memory-repository"),
  ]);

  return { offerReader: new InMemoryOfferRepository(fixtureCatalog) };
});

vi.mock("@/lib/locations/city", () => ({
  getCachedPublicCities: async () => [
    { id: "tunja", name: "Tunja", department: "Boyacá" },
  ],
}));

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();

  return { ...actual, connection: async () => {} };
});

describe("sitemap", () => {
  it("lists the global, city, restaurant and offer routes", async () => {
    const today = new Date();
    const paths = (await sitemap()).map((entry) => new URL(entry.url).pathname);

    expect(paths.slice(0, 3)).toEqual(["/", "/privacidad", "/terminos"]);
    expect(paths).toEqual(
      expect.arrayContaining([
        "/tunja",
        "/tunja/proximas-ofertas",
        "/tunja/restaurantes",
        "/tunja/enviar",
        "/tunja/agregar-restaurante",
      ]),
    );
    expect(paths.filter((path) => path.startsWith("/tunja/restaurantes/"))).toEqual(
      (await offerReader.getRestaurants("tunja", today)).map(
        (restaurant) => `/tunja/restaurantes/${restaurant.id}`,
      ),
    );
    expect(paths.filter((path) => path.startsWith("/tunja/oferta/"))).toEqual(
      (await offerReader.getAllOffers("tunja", today)).map(
        (offer) => `/tunja/oferta/${offer.id}`,
      ),
    );
    expect(paths).not.toContain("/proximas-ofertas");
    expect(paths).not.toContain("/restaurantes");
  });

  it("declares no lastmod, because no stored timestamp backs it", async () => {
    const entries = await sitemap();

    expect(entries.every((entry) => entry.lastModified === undefined)).toBe(
      true,
    );
  });
});

describe("getAllOffers", () => {
  const today = new Date("2026-11-06T12:00:00Z");

  it("leaves out the expired offer", async () => {
    expect(
      (await offerReader.getAllOffers("tunja", today)).map((offer) => offer.id),
    ).not.toContain("CORRAL2x1-0");
  });

  it("leaves out the offer that is still waiting for moderation", async () => {
    expect(
      (await offerReader.getAllOffers("tunja", today)).map((offer) => offer.id),
    ).not.toContain("WOKBebida-0");
  });

  it("keeps the ones running now and the ones that are about to start", async () => {
    const ids = (await offerReader.getAllOffers("tunja", today)).map(
      (offer) => offer.id,
    );

    expect(ids).toContain("DW99McJjokR-0");
    expect(ids).toContain("TAQUERIA3-0");
  });
});
