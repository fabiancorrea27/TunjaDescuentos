import { describe, expect, it } from "vitest";

import {
  nextRestaurantSlug,
  slugifyRestaurantName,
} from "@/lib/restaurants/slug";

describe("slugifyRestaurantName", () => {
  it("strips accents and lowercases", () => {
    expect(slugifyRestaurantName("Café Ñandú")).toBe("cafe-nandu");
  });

  it("turns spaces and punctuation into single hyphens", () => {
    expect(slugifyRestaurantName("  La Mona & Bar  ")).toBe("la-mona-bar");
  });

  it("returns an empty string when there is nothing usable", () => {
    expect(slugifyRestaurantName("🔥🔥")).toBe("");
  });

  it("caps the slug at 60 characters", () => {
    expect(slugifyRestaurantName("a".repeat(80))).toHaveLength(60);
  });

  it("never ends with a hyphen after the cut", () => {
    expect(slugifyRestaurantName(`${"a".repeat(59)} b`)).toMatch(/[a-z0-9]$/);
  });
});

describe("nextRestaurantSlug", () => {
  it("keeps the derived slug when it is free", async () => {
    expect(await nextRestaurantSlug("La Mona", async () => false)).toBe(
      "la-mona",
    );
  });

  it("appends a counter when it is taken", async () => {
    const taken = new Set(["la-mona", "la-mona-2"]);

    expect(
      await nextRestaurantSlug("La Mona", async (slug) => taken.has(slug)),
    ).toBe("la-mona-3");
  });

  it("falls back when the name has no usable characters", async () => {
    expect(await nextRestaurantSlug("!!!", async () => false)).toBe(
      "restaurante",
    );
  });

  it("falls back when the name yields a single character", async () => {
    expect(await nextRestaurantSlug("A", async () => false)).toBe(
      "restaurante",
    );
  });

  it("keeps the suffixed slug within 60 characters", async () => {
    const long = "a".repeat(60);
    const slug = await nextRestaurantSlug(long, async (value) => value === long);

    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug.endsWith("-2")).toBe(true);
  });
});
