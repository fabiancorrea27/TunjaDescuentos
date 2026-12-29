import { describe, expect, it } from "vitest";

import { restaurantDraft, restaurantEdit } from "@/lib/restaurants/draft";
import { RESTAURANT_CATEGORIES } from "@/lib/restaurants/options";

const valid = {
  id: "sabor-local",
  name: "Sabor Local",
  account: "saborlocal",
  category: "parrilla",
  cityId: "tunja",
  zone: "centro",
  neighbourhood: "maldonado",
};

describe("restaurantDraft", () => {
  it("accepts a complete structural draft", () => {
    expect(restaurantDraft.parse(valid)).toEqual(valid);
  });

  // The ingest lowercases nothing on its side: it looks the row up by whatever
  // the scraper sent, so the stored account has to be the lowercase handle.
  it("lowercases the account and drops a leading @", () => {
    expect(
      restaurantDraft.parse({ ...valid, account: "@SaborLocal" }).account,
    ).toBe("saborlocal");
  });

  it("treats an empty account as an empty string", () => {
    expect(restaurantDraft.parse({ ...valid, account: "" }).account).toBe("");
    expect(restaurantDraft.parse({ ...valid, account: "  " }).account).toBe("");
  });

  it("rejects an account that is not a handle", () => {
    expect(() =>
      restaurantDraft.parse({ ...valid, account: "sabor local" }),
    ).toThrow();
    expect(() =>
      restaurantDraft.parse({ ...valid, account: "sabor/local" }),
    ).toThrow();
  });

  it("rejects an identifier with spaces, uppercase or accents", () => {
    expect(() =>
      restaurantDraft.parse({ ...valid, id: "Sabor Local" }),
    ).toThrow();
    expect(() =>
      restaurantDraft.parse({ ...valid, id: "sabor_local" }),
    ).toThrow();
    expect(() => restaurantDraft.parse({ ...valid, id: "café" })).toThrow();
  });

  it("accepts a slug with numbers and inner hyphens", () => {
    expect(
      restaurantDraft.parse({ ...valid, id: "la-43-taqueria" }).id,
    ).toBe("la-43-taqueria");
  });

  it("requires a name, a category and a city", () => {
    expect(() => restaurantDraft.parse({ ...valid, name: "" })).toThrow();
    expect(() => restaurantDraft.parse({ ...valid, category: "" })).toThrow();
    expect(() => restaurantDraft.parse({ ...valid, cityId: "" })).toThrow();
  });

  it("rejects a category that is not in the list", () => {
    expect(() =>
      restaurantDraft.parse({ ...valid, category: "Parrilla" }),
    ).toThrow();
    expect(() =>
      restaurantDraft.parse({ ...valid, category: "asado" }),
    ).toThrow();
  });

  it("accepts every category the form offers", () => {
    for (const option of RESTAURANT_CATEGORIES) {
      expect(
        restaurantDraft.parse({ ...valid, category: option.value }).category,
      ).toBe(option.value);
    }
  });

  it("leaves city catalogue membership and the zone invariant to the server", () => {
    const parsed = restaurantDraft.parse({
      ...valid,
      neighbourhood: "fuera-de-lista",
      zone: "otra-zona",
    });

    expect(parsed.neighbourhood).toBe("fuera-de-lista");
    expect(parsed.zone).toBe("otra-zona");
  });

  // The neighbourhood is nullable rather than required: a chain with one branch
  // here has no single neighbourhood to name.
  it("keeps a restaurant with no neighbourhood and no zone", () => {
    const parsed = restaurantDraft.parse({
      ...valid,
      neighbourhood: "",
      zone: "",
    });

    expect(parsed.neighbourhood).toBeNull();
    expect(parsed.zone).toBeNull();
  });

  it("accepts a draft that omits the optional place fields", () => {
    const parsed = restaurantDraft.parse({
      id: valid.id,
      name: valid.name,
      account: valid.account,
      category: valid.category,
      cityId: valid.cityId,
    });

    expect(parsed.neighbourhood).toBeNull();
    expect(parsed.zone).toBeNull();
  });

  it("trims the fields it stores and lowercases place slugs", () => {
    const parsed = restaurantDraft.parse({
      ...valid,
      id: "  sabor-local  ",
      name: "  Sabor Local  ",
      category: "  parrilla  ",
      neighbourhood: "  Maldonado  ",
      zone: "  Centro  ",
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
      cityId: "tunja",
      neighbourhood: "las-quintas",
      zone: "norte",
    });

    expect(parsed).toEqual({
      name: "Sabor Local",
      account: "saborlocal",
      category: "parrilla",
      cityId: "tunja",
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
      cityId: "tunja",
      neighbourhood: "",
      zone: "",
    });

    expect(parsed).not.toHaveProperty("id");
    expect(parsed.zone).toBeNull();
  });
});
