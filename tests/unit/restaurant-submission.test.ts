import { describe, expect, it } from "vitest";

import {
  RESTAURANT_SUBMISSION_FIELDS,
  restaurantSubmission,
} from "@/lib/restaurants/submission";

const valid = {
  name: "La Mona",
  category: "parrilla",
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

  it("derives the zone from the chosen neighbourhood", () => {
    expect(restaurantSubmission.parse(valid).zone).toBe("centro");
  });

  it("rejects a category outside the list", () => {
    const result = restaurantSubmission.safeParse({
      ...valid,
      category: "astronauta",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a neighbourhood outside the list", () => {
    const result = restaurantSubmission.safeParse({
      ...valid,
      neighbourhood: "marte",
    });

    expect(result.success).toBe(false);
  });

  it("requires the privacy policy to be accepted", () => {
    const result = restaurantSubmission.safeParse({ ...valid, consent: "" });

    expect(result.success).toBe(false);
  });

  it("requires a name", () => {
    const result = restaurantSubmission.safeParse({ ...valid, name: "" });

    expect(result.success).toBe(false);
  });

  it("lists every field the form echoes back on a rejection", () => {
    expect(RESTAURANT_SUBMISSION_FIELDS).toEqual([
      "name",
      "category",
      "neighbourhood",
      "account",
      "consent",
    ]);
  });
});
