import { describe, expect, it } from "vitest";

import { firstParam, matchesSearch } from "@/lib/search";

describe("firstParam", () => {
  it("takes the first of repeated query values", () => {
    expect(firstParam("uno")).toBe("uno");
    expect(firstParam(["uno", "dos"])).toBe("uno");
    expect(firstParam(undefined)).toBeUndefined();
  });
});

describe("matchesSearch", () => {
  it("ignores case and accents", () => {
    expect(matchesSearch("panaderia", "Panadería La Mona")).toBe(true);
    expect(matchesSearch("PANADERÍA", "panaderia la mona")).toBe(true);
  });

  it("matches every word in any order across fields", () => {
    expect(
      matchesSearch("parrilla e2e", "Parrilla E2E", "e2e-parrilla"),
    ).toBe(true);
    expect(
      matchesSearch("e2e parrilla", "Parrilla E2E", "e2e-parrilla"),
    ).toBe(true);
    expect(matchesSearch("parrilla wok", "Parrilla E2E", "e2e-parrilla")).toBe(
      false,
    );
  });

  it("treats an empty query as matching everything", () => {
    expect(matchesSearch(undefined, "Parrilla E2E")).toBe(true);
    expect(matchesSearch("   ", "Parrilla E2E")).toBe(true);
  });

  it("ignores empty fields", () => {
    expect(matchesSearch("tunja", null, "Tunja", undefined)).toBe(true);
  });
});
