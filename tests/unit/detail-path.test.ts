import { describe, expect, it } from "vitest";

import { parseDetailPath } from "@/lib/offers/detail-path";

describe("parseDetailPath", () => {
  it("recognizes an offer detail path inside a city", () => {
    expect(parseDetailPath("/tunja/oferta/LAT2x1Nov-0")).toEqual({
      kind: "offer",
      cityId: "tunja",
      id: "LAT2x1Nov-0",
    });
  });

  it("recognizes a restaurant detail path inside a city", () => {
    expect(parseDetailPath("/bogota/restaurantes/la-tertulia")).toEqual({
      kind: "restaurant",
      cityId: "bogota",
      id: "la-tertulia",
    });
  });

  it("ignores the trailing slash", () => {
    expect(parseDetailPath("/tunja/oferta/LAT2x1Nov-0/")).toEqual({
      kind: "offer",
      cityId: "tunja",
      id: "LAT2x1Nov-0",
    });
  });

  it("decodes city and detail segments", () => {
    expect(parseDetailPath("/tunja/oferta/caf%C3%A9")).toEqual({
      kind: "offer",
      cityId: "tunja",
      id: "café",
    });
  });

  it("ignores legacy and directory paths", () => {
    expect(parseDetailPath("/restaurantes")).toBeNull();
    expect(parseDetailPath("/oferta")).toBeNull();
    expect(parseDetailPath("/tunja/restaurantes")).toBeNull();
    expect(parseDetailPath("/tunja/oferta")).toBeNull();
    expect(parseDetailPath("/")).toBeNull();
  });

  it("ignores nested paths and legacy flat details", () => {
    expect(parseDetailPath("/oferta/a")).toBeNull();
    expect(parseDetailPath("/restaurantes/a")).toBeNull();
    expect(parseDetailPath("/tunja/oferta/a/b")).toBeNull();
    expect(parseDetailPath("/tunja/restaurantes/a/b")).toBeNull();
    expect(parseDetailPath("/p/shortcode")).toBeNull();
  });
});
