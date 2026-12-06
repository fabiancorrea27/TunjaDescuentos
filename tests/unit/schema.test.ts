import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  offerSchema,
  restaurantSchema,
} from "../../src/lib/offers/validation";

const schema = readFileSync(
  fileURLToPath(new URL("../../prisma/schema.prisma", import.meta.url)),
  "utf8",
);

function modelBlock(name: string): string {
  const match = schema.match(
    new RegExp(`model ${name} \\{([\\s\\S]*?)\\n\\}`),
  );

  if (match === null) {
    throw new Error(`model ${name} not found in prisma/schema.prisma`);
  }

  return match[1];
}

function fieldNames(block: string): string[] {
  return block
    .split("\n")
    .map((line) => line.trim())
    .filter(
      (line) =>
        line.length > 0 &&
        !line.startsWith("//") &&
        !line.startsWith("@@"),
    )
    .map((line) => line.split(/\s+/)[0]);
}

describe("prisma schema", () => {
  it("keeps every field of the offer contract", () => {
    const fields = fieldNames(modelBlock("Offer"));

    expect(
      Object.keys(offerSchema.shape).filter((key) => !fields.includes(key)),
    ).toEqual([]);
  });

  it("keeps every field of the restaurant contract", () => {
    const fields = fieldNames(modelBlock("Restaurant"));

    expect(
      Object.keys(restaurantSchema.shape).filter((key) => !fields.includes(key)),
    ).toEqual([]);
  });

  it("keeps the shortcode unique when there is a post behind it", () => {
    expect(modelBlock("Offer")).toMatch(/shortcode\s+String\?\s+@unique/);
  });

  it("lets an offer live without an Instagram post", () => {
    const block = modelBlock("Offer");

    expect(block).toMatch(/shortcode\s+String\?/);
    expect(block).toMatch(/url\s+String\?/);
  });

  it("stores validity as dates, not timestamps", () => {
    const block = modelBlock("Offer");

    expect(block).toMatch(/validFrom\s+DateTime\s+@db\.Date/);
    expect(block).toMatch(/validTo\s+DateTime\s+@db\.Date/);
  });
});
