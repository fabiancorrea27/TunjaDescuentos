import { describe, expect, it } from "vitest";

import {
  contentSecurityPolicy,
  contentSecurityPolicyFor,
  securityHeaders,
} from "@/lib/security-headers";

const directives = contentSecurityPolicy.split("; ");

function directive(name: string): string | undefined {
  return directives.find((entry) => entry.startsWith(`${name} `));
}

describe("contentSecurityPolicy", () => {
  it("loads scripts from no origin but ours", () => {
    const scriptSource = directive("script-src") ?? "";
    expect(scriptSource).not.toMatch(/https?:|\*/);
  });

  it("allows eval only in development", () => {
    expect(contentSecurityPolicyFor("development")).toContain(
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    );
    expect(contentSecurityPolicyFor("production")).toContain(
      "script-src 'self' 'unsafe-inline'",
    );
    expect(contentSecurityPolicyFor("production")).not.toContain(
      "'unsafe-eval'",
    );
  });

  it("refuses to be framed", () => {
    expect(directive("frame-ancestors")).toBe("frame-ancestors 'none'");
  });

  it("lets Sentry report from the browser", () => {
    const connectSource = directive("connect-src") ?? "";
    expect(connectSource).toContain("https://*.ingest.sentry.io");
    expect(connectSource).toContain("https://*.ingest.us.sentry.io");
  });
});

describe("securityHeaders", () => {
  it("serves the policy and the hardening headers together", () => {
    expect(securityHeaders.map((header) => header.key)).toEqual([
      "Content-Security-Policy",
      "Strict-Transport-Security",
      "X-Content-Type-Options",
      "Referrer-Policy",
      "Permissions-Policy",
    ]);
  });
});
