import { describe, expect, it } from "vitest";

import { parseEnv } from "@/lib/env";

const valid = {
  DATABASE_URL: "postgresql://postgres:postgres@localhost:5433/ofertas",
  NEXT_PUBLIC_SITE_URL: "https://ofertas-tunja.test",
};

describe("parseEnv", () => {
  it("returns the values when both variables are valid", () => {
    expect(parseEnv(valid)).toEqual(valid);
  });

  it("names the missing database url", () => {
    expect(() => parseEnv({ ...valid, DATABASE_URL: undefined })).toThrow(
      /DATABASE_URL/,
    );
  });

  it("names the missing site url", () => {
    expect(() => parseEnv({ ...valid, NEXT_PUBLIC_SITE_URL: undefined })).toThrow(
      /NEXT_PUBLIC_SITE_URL/,
    );
  });

  it("rejects a site url without protocol", () => {
    expect(() =>
      parseEnv({ ...valid, NEXT_PUBLIC_SITE_URL: "localhost:3000" }),
    ).toThrow(/NEXT_PUBLIC_SITE_URL/);
  });
});
