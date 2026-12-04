import { describe, expect, it } from "vitest";

import { offerHighlight } from "@/lib/offers/highlight";

// The values below are the real ones in the database, not invented: four combo,
// three discount, three freebie and two two_for_one offers.
describe("offerHighlight", () => {
  it("leads a discount with its percentage and drops the repetition", () => {
    expect(offerHighlight("discount", "20%")).toEqual({
      headline: "20%",
      detail: null,
    });
    expect(offerHighlight("discount", "15%")).toEqual({
      headline: "15%",
      detail: null,
    });
  });

  it("reads a percentage out of a longer sentence", () => {
    expect(offerHighlight("discount", "20% de descuento en la cuenta")).toEqual({
      headline: "20%",
      detail: "20% de descuento en la cuenta",
    });
  });

  it("keeps the spelled-out form of the same discount as the detail", () => {
    expect(offerHighlight("discount", "descuento del 25 %")).toEqual({
      headline: "25%",
      detail: "descuento del 25 %",
    });
  });

  it("falls back to the type name when a discount carries no number", () => {
    expect(offerHighlight("discount", "Descuento especial")).toEqual({
      headline: "Descuento",
      detail: "Descuento especial",
    });
  });

  it("says 2x1 once, whatever the spacing or case", () => {
    for (const value of ["2x1", "2 x 1", "2X1", "2 por 1"]) {
      expect(offerHighlight("two_for_one", value)).toEqual({
        headline: "2x1",
        detail: null,
      });
    }
  });

  it("keeps a two-for-one value that is not literally 2x1", () => {
    expect(offerHighlight("two_for_one", "dos pizzas por una")).toEqual({
      headline: "2x1",
      detail: "dos pizzas por una",
    });
  });

  it("lifts the price out of a combo and keeps the Colombian thousands dot", () => {
    expect(offerHighlight("combo", "Combo a 18.000")).toEqual({
      headline: "Combo",
      detail: "desde $18.000",
    });
    expect(offerHighlight("combo", "$22.000")).toEqual({
      headline: "Combo",
      detail: "desde $22.000",
    });
  });

  it("keeps a combo value with no price instead of inventing one", () => {
    expect(offerHighlight("combo", "Veterana XXL para 10")).toEqual({
      headline: "Combo",
      detail: "Veterana XXL para 10",
    });
    // "Combo completo" still says the combo is the whole meal, which is worth
    // keeping; only a bare "Combo" would leave nothing to add.
    expect(offerHighlight("combo", "Combo completo")).toEqual({
      headline: "Combo",
      detail: "completo",
    });
    expect(offerHighlight("combo", "Combo")).toEqual({
      headline: "Combo",
      detail: null,
    });
  });

  it("does not read a party size as a price", () => {
    // "para 10" is ten people, not ten pesos: a bare number is not a price.
    expect(offerHighlight("combo", "Combo para 10")).toEqual({
      headline: "Combo",
      detail: "para 10",
    });
    expect(offerHighlight("combo", "Combo 22 mil")).toEqual({
      headline: "Combo",
      detail: "desde $22",
    });
  });

  it("drops a freebie value that only says it is free", () => {
    expect(offerHighlight("freebie", "Algo gratis")).toEqual({
      headline: "Gratis",
      detail: null,
    });
    expect(offerHighlight("freebie", "sin costo")).toEqual({
      headline: "Gratis",
      detail: null,
    });
  });

  it("keeps what exactly is free", () => {
    expect(offerHighlight("freebie", "Bebida gratis")).toEqual({
      headline: "Gratis",
      detail: "Bebida gratis",
    });
    expect(offerHighlight("freebie", "Porción gratis")).toEqual({
      headline: "Gratis",
      detail: "Porción gratis",
    });
  });

  it("never returns an empty headline, even for blank or padded values", () => {
    for (const type of ["discount", "two_for_one", "combo", "freebie"] as const) {
      for (const value of ["", "   ", "\n"]) {
        const result = offerHighlight(type, value);
        expect(result.headline.length).toBeGreaterThan(0);
        expect(result.detail).toBeNull();
      }
    }
  });
});
