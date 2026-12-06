import { describe, expect, it } from "vitest";

import { assertSeedable, PREVIEW_HOST } from "../../prisma/seed-guard";

function urlFor(host: string): string {
  return `postgresql://user:pass@${host}/neondb?sslmode=require`;
}

describe("assertSeedable", () => {
  it("accepts the local development database", () => {
    expect(() => assertSeedable(urlFor("localhost:5433"))).not.toThrow();
    expect(() => assertSeedable(urlFor("127.0.0.1:5433"))).not.toThrow();
  });

  it("accepts the Neon preview branch", () => {
    expect(() => assertSeedable(urlFor(PREVIEW_HOST))).not.toThrow();
  });

  // The whole point of the guard: production holds the real offers, and the seed
  // upserts the demo catalogue, so a stray DATABASE_URL would write over them.
  it("refuses the Neon production branch", () => {
    expect(() =>
      assertSeedable(
        urlFor("ep-super-king-bbis9r4w.c-15.us-east-1.aws.neon.tech"),
      ),
    ).toThrow(/Refusing to seed/);
  });

  it("refuses any other Neon branch, not just production", () => {
    expect(() =>
      assertSeedable(urlFor("ep-some-other-branch.c-15.us-east-1.aws.neon.tech")),
    ).toThrow(/Refusing to seed/);
  });

  it("refuses a remote host that is not Neon", () => {
    expect(() => assertSeedable(urlFor("db.example.com:5432"))).toThrow(
      /Refusing to seed/,
    );
  });

  it("refuses a subdomain that only looks local", () => {
    expect(() => assertSeedable(urlFor("localhost.evil.example"))).toThrow(
      /Refusing to seed/,
    );
  });

  it("refuses an unset or empty DATABASE_URL instead of falling back", () => {
    expect(() => assertSeedable(undefined)).toThrow(/not set/);
    expect(() => assertSeedable("")).toThrow(/not set/);
  });

  it("refuses a value that is not a URL", () => {
    expect(() => assertSeedable("not-a-url")).toThrow(/not a valid URL/);
  });

  it("names the refused host, so the failure says what to fix", () => {
    expect(() => assertSeedable(urlFor("db.example.com:5432"))).toThrow(
      /db\.example\.com/,
    );
  });
});
