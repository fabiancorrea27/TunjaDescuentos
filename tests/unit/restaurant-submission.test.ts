import { describe, expect, it } from "vitest";

import {
  RESTAURANT_SUBMISSION_FIELDS,
  restaurantSubmission,
} from "@/lib/restaurants/submission";

const valid = {
  name: "La Mona",
  category: "parrilla",
  cityId: "tunja",
  zone: "centro",
  neighbourhood: "maldonado",
  account: "@LaMona",
  consent: "on",
};

describe("restaurantSubmission", () => {
  it("accepts a complete restaurant", () => {
    expect(restaurantSubmission.safeParse(valid).success).toBe(true);
  });

  it("trims the name and normalises the account", () => {
    const parsed = restaurantSubmission.parse({
      ...valid,
      name: "  La Mona  ",
      account: "  @LaMona  ",
    });

    expect(parsed.name).toBe("La Mona");
    expect(parsed.account).toBe("lamona");
  });

  it("passes city, zone and neighbourhood through for server validation", () => {
    const parsed = restaurantSubmission.parse(valid);
    expect(parsed.cityId).toBe("tunja");
    expect(parsed.zone).toBe("centro");
    expect(parsed.neighbourhood).toBe("maldonado");
  });

  it("rejects a category outside the list", () => {
    expect(
      restaurantSubmission.safeParse({ ...valid, category: "astronauta" })
        .success,
    ).toBe(false);
  });

  it("requires the privacy policy to be accepted", () => {
    expect(
      restaurantSubmission.safeParse({ ...valid, consent: "" }).success,
    ).toBe(false);
  });

  it("requires a name", () => {
    expect(
      restaurantSubmission.safeParse({ ...valid, name: "" }).success,
    ).toBe(false);
  });

  it("lists every field the form echoes back on a rejection", () => {
    expect(RESTAURANT_SUBMISSION_FIELDS).toEqual([
      "name",
      "category",
      "zone",
      "neighbourhood",
      "account",
      "consent",
    ]);
  });
});
