// Next streams the RSC payload and the Turbopack bootstrap as inline scripts, so
// without 'unsafe-inline' the page never hydrates (measured: 3 to 11 blocked
// scripts per route). A nonce would allow them narrowly, but this app builds with
// `cacheComponents` (PPR) and Next documents nonces as incompatible with it, since
// the static shell has no request to carry one. What is left is the guarantee the
// story asks for: no origin but ours may load a script.
export const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  // Next inlines the styles it needs; a nonce is unavailable here.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  // Sentry reports browser errors to its ingest host from the page itself.
  "connect-src 'self' https://*.ingest.sentry.io",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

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
