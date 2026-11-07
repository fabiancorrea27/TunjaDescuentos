import { describe, expect, it } from "vitest";

import sitemap from "@/app/sitemap";
import { getAllOffers } from "@/lib/offers/repository";

describe("sitemap", () => {
  it("lists the static routes, the restaurants and the current offers", () => {
    const paths = sitemap().map((entry) => new URL(entry.url).pathname);

    expect(paths).toEqual([
      "/",
      "/semana",
      "/restaurantes",
      "/restaurantes/papa-paay",
      "/restaurantes/papas-burguer",
      "/oferta/DW99McJjokR-0",
      "/oferta/DbMD3a-Bh_J-0",
    ]);
  });
});

describe("getAllOffers", () => {
  it("leaves out expired offers", () => {
    expect(getAllOffers(new Date("2026-11-06T12:00:00Z"))).toHaveLength(2);
  });
});
