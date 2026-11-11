import { describe, expect, it } from "vitest";

import { parseDetailPath } from "@/lib/offers/detail-path";

describe("parseDetailPath", () => {
  it("recognizes an offer detail path", () => {
    expect(parseDetailPath("/oferta/LAT2x1Nov-0")).toEqual({
      kind: "offer",
      id: "LAT2x1Nov-0",
    });
  });

  it("recognizes a restaurant detail path", () => {
    expect(parseDetailPath("/restaurantes/la-tertulia")).toEqual({
      kind: "restaurant",
      id: "la-tertulia",
    });
  });

  it("ignores the trailing slash", () => {
    expect(parseDetailPath("/oferta/LAT2x1Nov-0/")).toEqual({
      kind: "offer",
      id: "LAT2x1Nov-0",
    });
  });

  it("decodes the segment", () => {
    expect(parseDetailPath("/oferta/caf%C3%A9")).toEqual({
      kind: "offer",
      id: "café",
    });
  });

  it("ignores directory paths", () => {
    expect(parseDetailPath("/restaurantes")).toBeNull();
    expect(parseDetailPath("/oferta")).toBeNull();
    expect(parseDetailPath("/")).toBeNull();
  });

  it("ignores nested paths", () => {
    expect(parseDetailPath("/oferta/a/b")).toBeNull();
    expect(parseDetailPath("/restaurantes/a/b")).toBeNull();
    expect(parseDetailPath("/p/shortcode")).toBeNull();
  });
});
