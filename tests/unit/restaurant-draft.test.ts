import { describe, expect, it } from "vitest";

import { restaurantDraft, restaurantEdit } from "@/lib/restaurants/draft";
import {
  RESTAURANT_CATEGORIES,
  TUNJA_NEIGHBOURHOODS,
  TUNJA_ZONES,
} from "@/lib/restaurants/options";

const valid = {
  id: "sabor-local",
  name: "Sabor Local",
  account: "saborlocal",
  category: "parrilla",
  neighbourhood: "maldonado",
};

describe("restaurantDraft", () => {
  it("accepts a complete draft and derives its zone", () => {
    const parsed = restaurantDraft.parse(valid);

    expect(parsed).toEqual({ ...valid, zone: "centro" });
  });

  // The ingest lowercases nothing on its side: it looks the row up by whatever
  // the scraper sent, so the stored account has to be the lowercase handle.
  it("lowercases the account and drops a leading @", () => {
    expect(restaurantDraft.parse({ ...valid, account: "@SaborLocal" }).account).toBe(
      "saborlocal",
    );
  });

  it("treats an empty account as no account rather than an empty string", () => {
    expect(restaurantDraft.parse({ ...valid, account: "" }).account).toBe("");
    expect(restaurantDraft.parse({ ...valid, account: "  " }).account).toBe("");
  });

  it("rejects an account that is not a handle", () => {
    expect(() => restaurantDraft.parse({ ...valid, account: "sabor local" })).toThrow();
    expect(() => restaurantDraft.parse({ ...valid, account: "sabor/local" })).toThrow();
  });

  it("rejects an identifier with spaces, uppercase or accents", () => {
    expect(() => restaurantDraft.parse({ ...valid, id: "Sabor Local" })).toThrow();
    expect(() => restaurantDraft.parse({ ...valid, id: "sabor_local" })).toThrow();
    expect(() => restaurantDraft.parse({ ...valid, id: "café" })).toThrow();
  });

  it("accepts a slug with numbers and inner hyphens", () => {
    expect(restaurantDraft.parse({ ...valid, id: "la-43-taqueria" }).id).toBe(
      "la-43-taqueria",
    );
  });

  it("requires a name and a category", () => {
    expect(() => restaurantDraft.parse({ ...valid, name: "" })).toThrow();
    expect(() => restaurantDraft.parse({ ...valid, category: "" })).toThrow();
  });

  // Free text let the same place appear as "Parrilla" and "parrilla", which split
  // the public filter into separate entries.
  it("rejects a category that is not in the list", () => {
    expect(() => restaurantDraft.parse({ ...valid, category: "Parrilla" })).toThrow();
    expect(() => restaurantDraft.parse({ ...valid, category: "asado" })).toThrow();
  });

  it("rejects a neighbourhood that is not in the list", () => {
    expect(() => restaurantDraft.parse({ ...valid, neighbourhood: "UPTC" })).toThrow();
    expect(() => restaurantDraft.parse({ ...valid, neighbourhood: "Maldonado" })).toThrow();
  });

  it("accepts every category and neighbourhood the form offers", () => {
    for (const option of RESTAURANT_CATEGORIES) {
      expect(
        restaurantDraft.parse({ ...valid, category: option.value }).category,
      ).toBe(option.value);
    }
    for (const option of TUNJA_NEIGHBOURHOODS) {
      expect(
        restaurantDraft.parse({ ...valid, neighbourhood: option.value })
          .neighbourhood,
      ).toBe(option.value);
    }
  });

  // The whole point of deriving the zone: it cannot disagree with the barrio, and
  // the filter stays at five buckets instead of one per neighbourhood.
  it("derives the zone from the neighbourhood, never from the input", () => {
    const parsed = restaurantDraft.parse({
      ...valid,
      neighbourhood: "las-quintas",
      zone: "sur",
    });

    expect(parsed.zone).toBe("norte");
  });

  it("only ever produces a zone the filter offers", () => {
    for (const option of TUNJA_NEIGHBOURHOODS) {
      const parsed = restaurantDraft.parse({ ...valid, neighbourhood: option.value });
      expect(TUNJA_ZONES.some((zone) => zone.value === parsed.zone)).toBe(true);
    }
  });

  // The neighbourhood is nullable rather than required: a chain with one branch
  // here has no single neighbourhood to name.
  it("keeps a restaurant with no neighbourhood and no zone", () => {
    const parsed = restaurantDraft.parse({ ...valid, neighbourhood: "" });

    expect(parsed.neighbourhood).toBeNull();
    expect(parsed.zone).toBeNull();
  });

  it("accepts a draft that omits the neighbourhood entirely", () => {
    const parsed = restaurantDraft.parse({
      id: valid.id,
      name: valid.name,
      account: valid.account,
      category: valid.category,
    });

    expect(parsed.neighbourhood).toBeNull();
    expect(parsed.zone).toBeNull();
  });

  it("trims the fields it stores", () => {
    const parsed = restaurantDraft.parse({
      ...valid,
      id: "  sabor-local  ",
      name: "  Sabor Local  ",
      category: "  parrilla  ",
      neighbourhood: "  maldonado  ",
    });

    expect(parsed).toMatchObject({
      id: "sabor-local",
      name: "Sabor Local",
      category: "parrilla",
      neighbourhood: "maldonado",
      zone: "centro",
    });
  });
});

describe("restaurantEdit", () => {
  it("is the same contract without the identifier", () => {
    const parsed = restaurantEdit.parse({
      name: "Sabor Local",
      account: "saborlocal",
      category: "parrilla",
      neighbourhood: "las-quintas",
    });

    expect(parsed).toEqual({
      name: "Sabor Local",
      account: "saborlocal",
      category: "parrilla",
      neighbourhood: "las-quintas",
      zone: "norte",
    });
  });

  // The identifier is the primary key and the public URL, so an edit cannot
  // change it: the field is not part of the contract at all.
  it("drops an identifier the caller tries to send", () => {
    const parsed = restaurantEdit.parse({
      id: "otro-id",
      name: "Sabor Local",
      account: "",
      category: "parrilla",
      neighbourhood: "",
    });

    expect(parsed).not.toHaveProperty("id");
    expect(parsed.zone).toBeNull();
  });
});
