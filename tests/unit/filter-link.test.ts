import { describe, expect, it } from "vitest";

import { buildHref } from "@/components/filter-bar";

describe("buildHref", () => {
  it("adds the category and keeps the zone already chosen", () => {
    expect(
      buildHref("/", { category: "Comida asiática", zone: "Centro" }, "categoria", "Pizza"),
    ).toBe("/?categoria=Pizza&zona=Centro");
  });

  it("adds the zone and keeps the category already chosen", () => {
    expect(
      buildHref("/proximas-ofertas", { zone: "Centro", category: "Pizza" }, "zona", "Norte"),
    ).toBe("/proximas-ofertas?categoria=Pizza&zona=Norte");
  });

  it("drops the filter when the link points at every value", () => {
    expect(buildHref("/", { zone: "Centro" }, "zona", undefined)).toBe("/");
  });

  it("leaves the other filter alone when one is cleared", () => {
    expect(
      buildHref("/", { category: "Pizza", zone: "Centro" }, "categoria", undefined),
    ).toBe("/?zona=Centro");
  });

  it("encodes a value with spaces so the link stays valid", () => {
    expect(buildHref("/", {}, "zona", "La Florida")).toBe("/?zona=La+Florida");
  });
});
