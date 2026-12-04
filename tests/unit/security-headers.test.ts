import { describe, expect, it } from "vitest";

import { contentSecurityPolicy, securityHeaders } from "@/lib/security-headers";

const directives = contentSecurityPolicy.split("; ");

function directive(name: string): string | undefined {
  return directives.find((entry) => entry.startsWith(`${name} `));
}

describe("contentSecurityPolicy", () => {
  it("loads scripts from no origin but ours", () => {
    const scriptSource = directive("script-src") ?? "";
    expect(scriptSource).not.toMatch(/https?:|\*/);
  });

  it("refuses to be framed", () => {
    expect(directive("frame-ancestors")).toBe("frame-ancestors 'none'");
  });

  it("lets Sentry report from the browser", () => {
    expect(directive("connect-src")).toContain("https://*.ingest.sentry.io");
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
