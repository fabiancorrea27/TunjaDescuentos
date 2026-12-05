import { describe, expect, it } from "vitest";

import { withoutContactSuffix } from "@/lib/offers/public-conditions";

// Offers submitted before the contact column existed carry the submitter's
// phone or email appended to the published text. The public read path strips
// it so a stale row can never publish a private contact.
describe("withoutContactSuffix", () => {
  it("removes the appended contact", () => {
    expect(
      withoutContactSuffix("Válido hasta agotar existencias. Contacto: 3001234567"),
    ).toBe("Válido hasta agotar existencias.");
  });

  it("removes an email contact", () => {
    expect(withoutContactSuffix("Solo en el local. Contacto: ana@example.com")).toBe(
      "Solo en el local.",
    );
  });

  it("leaves a value that never had a contact untouched", () => {
    expect(withoutContactSuffix("Solo en el local.")).toBe("Solo en el local.");
  });

  it("uses the last marker, so a conditions text that mentions one keeps the earlier part", () => {
    // A moderator writing "Contacto: ver en el local" stays; only the appended
    // suffix at the end is the submitter's private data.
    expect(
      withoutContactSuffix("Contacto: ver en el local. Contacto: 3001234567"),
    ).toBe("Contacto: ver en el local.");
  });

  it("does not break when the contact is the whole value", () => {
    expect(withoutContactSuffix(" Contacto: 3001234567")).toBe("");
  });

  it("trims the trailing space the marker leaves behind", () => {
    expect(withoutContactSuffix("Solo en el local Contacto: 3001234567")).toBe(
      "Solo en el local",
    );
  });
});
