import { describe, expect, it } from "vitest";

import {
  ACCOUNTS_FILE_HEADER,
  formatAccountsFile,
  normalizeAccounts,
} from "@/lib/restaurants/accounts";

describe("normalizeAccounts", () => {
  it("strips the at sign, surrounding space and case", () => {
    expect(normalizeAccounts([" @La_Moncha "])).toEqual(["la_moncha"]);
  });

  it("deduplicates handles that only differ in their prefix or case", () => {
    expect(
      normalizeAccounts(["@la_moncha", "LA_MONCHA", "la_moncha"]),
    ).toEqual(["la_moncha"]);
  });

  it("drops missing, empty and at-sign-only handles", () => {
    expect(normalizeAccounts([null, "", "   ", "@"])).toEqual([]);
  });

  it("sorts the result", () => {
    expect(normalizeAccounts(["zeta", "alfa", "beta"])).toEqual([
      "alfa",
      "beta",
      "zeta",
    ]);
  });
});

describe("formatAccountsFile", () => {
  it("writes the header, one handle per line and a trailing newline", () => {
    expect(formatAccountsFile(["alfa", "beta"])).toBe(
      `${ACCOUNTS_FILE_HEADER}\nalfa\nbeta\n`,
    );
  });
});
