import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

import { securityHeaders } from "./src/lib/security-headers";
import { sentryBuildSettings } from "./src/lib/sentry-build";

const sentry = sentryBuildSettings(process.env);

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_SENTRY_RELEASE: sentry.release,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    const legacy = [
      { source: "/semana", destination: "/tunja/proximas-ofertas" },
      { source: "/proximas-ofertas", destination: "/tunja/proximas-ofertas" },
      { source: "/restaurantes", destination: "/tunja/restaurantes" },
      {
        source: "/restaurantes/:path*",
        destination: "/tunja/restaurantes/:path*",
      },
      { source: "/oferta/:path*", destination: "/tunja/oferta/:path*" },
      { source: "/enviar", destination: "/tunja/enviar" },
      { source: "/enviar/:path*", destination: "/tunja/enviar/:path*" },
      {
        source: "/agregar-restaurante",
        destination: "/tunja/agregar-restaurante",
      },
      {
        source: "/agregar-restaurante/:path*",
        destination: "/tunja/agregar-restaurante/:path*",
      },
    ];

    return legacy.map((redirect) => ({
      ...redirect,
      statusCode: 301,
    }));
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Local builds and tests have no auth token, so they stay plain `next build`.
// Vercel deployments with the three Sentry build variables upload source maps
// and create the release; a failed upload warns instead of blocking the deploy.
const config =
  sentry.uploads === null
    ? nextConfig
    : withSentryConfig(nextConfig, {
        org: sentry.uploads.org,
        project: sentry.uploads.project,
        authToken: sentry.uploads.authToken,
        release: { name: sentry.release },
        silent: !process.env.CI,
        errorHandler: (error) => {
          console.warn(`Sentry build upload failed: ${error.message}`);
        },
      });

export default config;
