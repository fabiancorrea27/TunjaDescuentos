import { describe, expect, it } from "vitest";

import { parseEnv } from "@/lib/env";

const valid = {
  DATABASE_URL: "postgresql://postgres:postgres@localhost:5433/ofertas",
  NEXT_PUBLIC_SITE_URL: "https://ofertas-tunja.test",
  BETTER_AUTH_SECRET: "a-secret-long-enough-to-pass-the-check",
  INGEST_TOKEN: "an-ingest-token-long-enough-to-send-with",
};

describe("parseEnv", () => {
  it("returns the values when the variables are valid", () => {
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

  it("names the missing auth secret", () => {
    expect(() => parseEnv({ ...valid, BETTER_AUTH_SECRET: undefined })).toThrow(
      /BETTER_AUTH_SECRET/,
    );
  });

  it("rejects an auth secret that is too short to sign with", () => {
    expect(() => parseEnv({ ...valid, BETTER_AUTH_SECRET: "short" })).toThrow(
      /BETTER_AUTH_SECRET/,
    );
  });

  it("names the missing ingest token", () => {
    expect(() => parseEnv({ ...valid, INGEST_TOKEN: undefined })).toThrow(
      /INGEST_TOKEN/,
    );
  });

  it("rejects an ingest token too short to be a secret", () => {
    expect(() => parseEnv({ ...valid, INGEST_TOKEN: "short" })).toThrow(
      /INGEST_TOKEN/,
    );
  });

  it("runs without a Sentry DSN, so local work and tests need nothing extra", () => {
    expect(parseEnv(valid)).toEqual(valid);
  });

  it("accepts the blank DSN that .env.example ships", () => {
    // Copying .env.example as-is must not stop the app: a blank DSN is absent.
    expect(() => parseEnv({ ...valid, NEXT_PUBLIC_SENTRY_DSN: "" })).not.toThrow();
  });

  it("rejects a DSN that is not a url when one is given", () => {
    expect(() => parseEnv({ ...valid, NEXT_PUBLIC_SENTRY_DSN: "not-a-url" })).toThrow(
      /NEXT_PUBLIC_SENTRY_DSN/,
    );
  });

  it("requires https for the deployed origin in Vercel production", () => {
    expect(() =>
      parseEnv({
        ...valid,
        NEXT_PUBLIC_SITE_URL: "http://ofertas-tunja.test",
        VERCEL_ENV: "production",
      }),
    ).toThrow(/NEXT_PUBLIC_SITE_URL/);

    expect(() =>
      parseEnv({
        ...valid,
        NEXT_PUBLIC_SITE_URL: "https://ofertas-tunja.test",
        VERCEL_ENV: "production",
      }),
    ).not.toThrow();
  });

  it("still accepts http outside Vercel production", () => {
    expect(() =>
      parseEnv({
        ...valid,
        NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
        VERCEL_ENV: "preview",
      }),
    ).not.toThrow();
  });
});
