import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    exclude: ["**/node_modules/**", "**/dist/**", "tests/database/**", "tests/e2e/**"],
    env: {
      DATABASE_URL:
        "postgresql://postgres:postgres@localhost:5434/ofertas?schema=public",
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
      BETTER_AUTH_SECRET: "test-secret-not-used-by-any-real-session",
      INGEST_TOKEN: "test-ingest-token-not-used-by-any-real-scraper",
    },
  },
});
