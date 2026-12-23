import { describe, expect, it } from "vitest";

import { dateKeyInBogota } from "@/lib/dates";
import {
  fieldErrors,
  offerSubmission,
} from "@/lib/offers/submission";

const tomorrow = dateKeyInBogota(new Date(Date.now() + 86_400_000));
const nextWeek = dateKeyInBogota(new Date(Date.now() + 7 * 86_400_000));

const valid = {
  restaurantId: "wok-andino",
  contact: "3001234567",
  title: "Bebida gratis con el menú",
  description: "Limonada natural sin costo con el menú del día.",
  conditions: "Solo para consumo en el local.",
  type: "freebie",
  value: "Limonada gratis",
  validFrom: tomorrow,
  validTo: nextWeek,
  consent: "on",
};

describe("offerSubmission", () => {
  it("accepts a complete offer", () => {
    expect(offerSubmission.safeParse(valid).success).toBe(true);
  });

  it("trims the text before storing it", () => {
    const parsed = offerSubmission.parse({
      ...valid,
      contact: "  3001234567  ",
      title: "  Bebida gratis  ",
    });

    expect(parsed.contact).toBe("3001234567");
    expect(parsed.title).toBe("Bebida gratis");
  });

  it("requires a restaurant chosen from the directory", () => {
    const result = offerSubmission.safeParse({ ...valid, restaurantId: "" });

    expect(result.success).toBe(false);
    expect(fieldErrors(result.error?.issues ?? []).restaurantId).toBe(
      "Elige tu restaurante.",
    );
  });

  it("says which field to fill when the select submits nothing at all", () => {
    // The disabled placeholder option is not submitted, so the value is null,
    // not "". Zod rejects on the type before min() runs, and without a message
    // there it reports its own English default.
    const result = offerSubmission.safeParse({ ...valid, restaurantId: null });

    expect(result.success).toBe(false);
    expect(fieldErrors(result.error?.issues ?? []).restaurantId).toBe(
      "Elige tu restaurante.",
    );
  });

  it("no longer accepts a restaurant name, category or zone", () => {
    // The three free-text fields are gone on purpose: they let an anonymous
    // request create a restaurant and set the public filter values.
    const parsed = offerSubmission.parse(valid);

    expect(parsed).not.toHaveProperty("restaurantName");
    expect(parsed).not.toHaveProperty("category");
    expect(parsed).not.toHaveProperty("zone");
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

  it("requires the privacy policy to be accepted", () => {
    const result = offerSubmission.safeParse({ ...valid, consent: "" });

    expect(result.success).toBe(false);
    expect(fieldErrors(result.error?.issues ?? []).consent).toBe(
      "Debes aceptar la política de privacidad.",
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
      contact: "",
      description: "corta",
    });

    const errors = fieldErrors(result.error?.issues ?? []);

    expect(errors.contact).toBe(
      "Déjanos un email o un teléfono para responderte.",
    );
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
