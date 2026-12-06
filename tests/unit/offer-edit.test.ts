import { describe, expect, it } from "vitest";

import { offerEdit } from "@/lib/moderation/edit";

const valid = {
  title: "Bebida gratis",
  description: "Limonada natural con el menú del día.",
  conditions: "Solo para consumo en el local.",
  value: "Una bebida sin costo",
  validFrom: "2026-11-01",
  validTo: "2026-11-30",
};

describe("offerEdit", () => {
  it("accepts a complete edit", () => {
    expect(offerEdit.safeParse(valid).success).toBe(true);
  });

  it("trims the text it stores", () => {
    const parsed = offerEdit.parse({ ...valid, title: "  Bebida gratis  " });

    expect(parsed.title).toBe("Bebida gratis");
  });

  it("rejects an end date before the start date", () => {
    const parsed = offerEdit.safeParse({
      ...valid,
      validFrom: "2026-11-30",
      validTo: "2026-11-01",
    });

    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.path).toEqual(["validTo"]);
    expect(parsed.error?.issues[0]?.message).toBe(
      "La fecha final no puede ser anterior a la inicial.",
    );
  });

  it("accepts a single-day offer", () => {
    expect(
      offerEdit.safeParse({ ...valid, validFrom: "2026-11-01", validTo: "2026-11-01" })
        .success,
    ).toBe(true);
  });

  it("rejects an empty title", () => {
    expect(offerEdit.safeParse({ ...valid, title: "" }).success).toBe(false);
  });

  it("does not accept a date in another format", () => {
    const parsed = offerEdit.safeParse({ ...valid, validTo: "30/11/2026" });

    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.message).toBe("Elige una fecha.");
  });
});
