import { describe, expect, it } from "vitest";

import sitemap from "@/app/sitemap";
import { getAllOffers, getRestaurants } from "@/lib/offers/repository";

describe("sitemap", () => {
  it("lists the static routes, every restaurant and every current offer", () => {
    const today = new Date();
    const paths = sitemap().map((entry) => new URL(entry.url).pathname);

    expect(paths.slice(0, 3)).toEqual(["/", "/semana", "/restaurantes"]);
    expect(paths.filter((path) => path.startsWith("/restaurantes/"))).toEqual(
      getRestaurants(today).map((restaurant) => `/restaurantes/${restaurant.id}`),
    );
    expect(paths.filter((path) => path.startsWith("/oferta/"))).toEqual(
      getAllOffers(today).map((offer) => `/oferta/${offer.id}`),
    );
  });
});

describe("getAllOffers", () => {
  const today = new Date("2026-11-06T12:00:00Z");

  it("leaves out the expired offer", () => {
    expect(getAllOffers(today).map((offer) => offer.id)).not.toContain(
      "CORRAL2x1-0",
    );
  });

  it("leaves out the offer that is still waiting for moderation", () => {
    expect(getAllOffers(today).map((offer) => offer.id)).not.toContain(
      "WOKBebida-0",
    );
  });

  it("keeps the ones running now and the ones that are about to start", () => {
    const ids = getAllOffers(today).map((offer) => offer.id);

    expect(ids).toContain("DW99McJjokR-0");
    expect(ids).toContain("TAQUERIA3-0");
  });
});
