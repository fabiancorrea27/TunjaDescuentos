import { describe, expect, it } from "vitest";

import { sentryBuildSettings } from "@/lib/sentry-build";

describe("sentryBuildSettings", () => {
  it("uses an explicit release first, then Vercel's commit, then local", () => {
    expect(
      sentryBuildSettings({
        SENTRY_RELEASE: "0.10.0",
        VERCEL_GIT_COMMIT_SHA: "abc123",
      }).release,
    ).toBe("0.10.0");
    expect(
      sentryBuildSettings({ VERCEL_GIT_COMMIT_SHA: "abc123" }).release,
    ).toBe("abc123");
    expect(sentryBuildSettings({}).release).toBe("local");
  });

  it("enables uploads only when org, project and token are all present", () => {
    expect(
      sentryBuildSettings({
        SENTRY_ORG: "tunja",
        SENTRY_PROJECT: "ofertas",
        SENTRY_AUTH_TOKEN: "token",
      }).uploads,
    ).toEqual({
      org: "tunja",
      project: "ofertas",
      authToken: "token",
    });

    expect(
      sentryBuildSettings({ SENTRY_ORG: "tunja", SENTRY_PROJECT: "ofertas" })
        .uploads,
    ).toBeNull();
    expect(
      sentryBuildSettings({
        SENTRY_ORG: " ",
        SENTRY_PROJECT: "ofertas",
        SENTRY_AUTH_TOKEN: "token",
      }).uploads,
    ).toBeNull();
  });
});
