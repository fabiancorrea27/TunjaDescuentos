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

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();

  return { ...actual, connection: async () => {} };
});

describe("sitemap", () => {
  it("lists the static routes, every restaurant and every current offer", async () => {
    const today = new Date();
    const paths = (await sitemap()).map((entry) => new URL(entry.url).pathname);

    expect(paths.slice(0, 3)).toEqual([
      "/",
      "/proximas-ofertas",
      "/restaurantes",
    ]);
    expect(paths.filter((path) => path.startsWith("/restaurantes/"))).toEqual(
      (await offerReader.getRestaurants(today)).map(
        (restaurant) => `/restaurantes/${restaurant.id}`,
      ),
    );
    expect(paths.filter((path) => path.startsWith("/oferta/"))).toEqual(
      (await offerReader.getAllOffers(today)).map(
        (offer) => `/oferta/${offer.id}`,
      ),
    );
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
      (await offerReader.getAllOffers(today)).map((offer) => offer.id),
    ).not.toContain("CORRAL2x1-0");
  });

  it("leaves out the offer that is still waiting for moderation", async () => {
    expect(
      (await offerReader.getAllOffers(today)).map((offer) => offer.id),
    ).not.toContain("WOKBebida-0");
  });

  it("keeps the ones running now and the ones that are about to start", async () => {
    const ids = (await offerReader.getAllOffers(today)).map((offer) => offer.id);

    expect(ids).toContain("DW99McJjokR-0");
    expect(ids).toContain("TAQUERIA3-0");
  });
});
