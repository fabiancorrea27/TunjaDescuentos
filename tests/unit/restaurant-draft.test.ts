import { describe, expect, it } from "vitest";

import { restaurantDraft } from "@/lib/restaurants/draft";

const valid = {
  id: "sabor-local",
  name: "Sabor Local",
  account: "saborlocal",
  category: "parrilla",
  zone: "Centro",
};

describe("restaurantDraft", () => {
  it("accepts a complete draft", () => {
    const parsed = restaurantDraft.parse(valid);

    expect(parsed).toEqual(valid);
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

  // null, not "": the column is nullable and the directory prints a missing zone
  // by omitting it, which an empty string would not do.
  it("turns a blank zone into null", () => {
    expect(restaurantDraft.parse({ ...valid, zone: "" }).zone).toBeNull();
    expect(restaurantDraft.parse({ ...valid, zone: "   " }).zone).toBeNull();
  });

  it("requires a name and a category", () => {
    expect(() => restaurantDraft.parse({ ...valid, name: "" })).toThrow();
    expect(() => restaurantDraft.parse({ ...valid, category: "" })).toThrow();
  });

  it("trims the fields it stores", () => {
    const parsed = restaurantDraft.parse({
      ...valid,
      id: "  sabor-local  ",
      name: "  Sabor Local  ",
      category: "  parrilla  ",
      zone: "  Centro  ",
    });

    expect(parsed).toMatchObject({
      id: "sabor-local",
      name: "Sabor Local",
      category: "parrilla",
      zone: "Centro",
    });
  });
});
