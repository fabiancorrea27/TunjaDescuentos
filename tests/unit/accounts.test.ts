import { describe, expect, it } from "vitest";

import {
  ACCOUNTS_FILE_HEADER,
  formatAccountsFile,
  groupAccountsByCity,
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

describe("groupAccountsByCity", () => {
  it("groups accounts by city and sorts cities and handles", () => {
    expect(
      groupAccountsByCity([
        { account: "@beta", cityId: "tunja" },
        { account: "alfa", cityId: "bogota" },
        { account: "gamma", cityId: "tunja" },
      ]),
    ).toEqual([
      { city: "bogota", accounts: ["alfa"] },
      { city: "tunja", accounts: ["beta", "gamma"] },
    ]);
  });

  it("drops empty accounts and cities left without accounts", () => {
    expect(
      groupAccountsByCity([
        { account: null, cityId: "tunja" },
        { account: "  ", cityId: "bogota" },
        { account: "alfa", cityId: "medellin" },
      ]),
    ).toEqual([{ city: "medellin", accounts: ["alfa"] }]);
  });
});

describe("formatAccountsFile", () => {
  it("writes the header and one [city] section per group", () => {
    expect(
      formatAccountsFile([
        { city: "bogota", accounts: ["alfa", "beta"] },
        { city: "tunja", accounts: ["gamma"] },
      ]),
    ).toBe(
      `${ACCOUNTS_FILE_HEADER}\n[bogota]\nalfa\nbeta\n\n[tunja]\ngamma\n`,
    );
  });
});
