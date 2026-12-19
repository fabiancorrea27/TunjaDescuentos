// Next inlines the RSC payload and the Turbopack bootstrap, so without
// 'unsafe-inline' nothing hydrates (measured: 3 to 11 blocked scripts per route).
// A nonce is incompatible with `cacheComponents` (PPR), whose shell has no request.
//
// React uses eval only in development to reconstruct server error stacks in the
// browser. Allowing it in production would weaken the policy for no benefit, so
// the policy is built per environment.
export function contentSecurityPolicyFor(
  nodeEnv: string | undefined,
): string {
  const scriptSource = `script-src 'self' 'unsafe-inline'${
    nodeEnv === "development" ? " 'unsafe-eval'" : ""
  }`;

  return [
    "default-src 'self'",
    scriptSource,
    // Next inlines the styles it needs; a nonce is unavailable here.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    // Sentry reports browser errors to its ingest host from the page itself.
    // The US-region DSN lives under ingest.us.sentry.io, which the plain
    // ingest.sentry.io wildcard does not match.
    "connect-src 'self' https://*.ingest.sentry.io https://*.ingest.us.sentry.io",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

export const contentSecurityPolicy = contentSecurityPolicyFor(
  process.env.NODE_ENV,
);

export const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];
