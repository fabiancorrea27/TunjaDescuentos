import { describe, expect, it } from "vitest";

import {
  fieldErrors,
  offerSubmission,
} from "@/lib/offers/submission";

const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
const nextWeek = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);

const valid = {
  restaurantName: "Wok Andino",
  category: "comida asiática",
  zone: "Centro",
  contact: "3001234567",
  title: "Bebida gratis con el menú",
  description: "Limonada natural sin costo con el menú del día.",
  conditions: "Solo para consumo en el local.",
  type: "freebie",
  value: "Limonada gratis",
  validFrom: tomorrow,
  validTo: nextWeek,
};

describe("offerSubmission", () => {
  it("accepts a complete offer", () => {
    expect(offerSubmission.safeParse(valid).success).toBe(true);
  });

  it("trims the text before storing it", () => {
    const parsed = offerSubmission.parse({
      ...valid,
      restaurantName: "  Wok Andino  ",
      title: "  Bebida gratis  ",
    });

    expect(parsed.restaurantName).toBe("Wok Andino");
    expect(parsed.title).toBe("Bebida gratis");
  });

  it("rejects an offer that ends before it starts", () => {
    const result = offerSubmission.safeParse({
      ...valid,
      validFrom: nextWeek,
      validTo: tomorrow,
    });

    expect(result.success).toBe(false);
    expect(fieldErrors(result.error?.issues ?? []).validTo).toBe(
      "La fecha final no puede ser anterior a la inicial.",
    );
  });

  it("rejects an offer that already ended", () => {
    const yesterday = new Date(Date.now() - 86_400_000)
      .toISOString()
      .slice(0, 10);

    const result = offerSubmission.safeParse({
      ...valid,
      validFrom: yesterday,
      validTo: yesterday,
    });

    expect(result.success).toBe(false);
    expect(fieldErrors(result.error?.issues ?? []).validTo).toBe(
      "La oferta no puede terminar en el pasado.",
    );
  });

  it("rejects an unknown promotion type", () => {
    const result = offerSubmission.safeParse({ ...valid, type: "sorteo" });

    expect(result.success).toBe(false);
    expect(fieldErrors(result.error?.issues ?? []).type).toBeDefined();
  });

  it("points each message at its own field", () => {
    const result = offerSubmission.safeParse({
      ...valid,
      restaurantName: "",
      description: "corta",
    });

    const errors = fieldErrors(result.error?.issues ?? []);

    expect(errors.restaurantName).toBe("Escribe el nombre del restaurante.");
    expect(errors.description).toBe(
      "Describe la promoción con un poco más de detalle.",
    );
    expect(errors.title).toBeUndefined();
  });

  it("keeps the first message when a field has more than one problem", () => {
    const issues = [
      { path: ["title"], message: "first" },
      { path: ["title"], message: "second" },
    ];

    expect(fieldErrors(issues).title).toBe("first");
  });
});
