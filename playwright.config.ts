import { defineConfig, devices } from "@playwright/test";

// Against the throwaway Postgres (db-test) on its own port, never the database
// somebody is using in development.
export const PORT = 3100;
export const BASE_URL = `http://localhost:${PORT}`;

export const E2E_ENV = {
  DATABASE_URL: "postgresql://postgres:postgres@localhost:5434/ofertas?schema=public",
  NEXT_PUBLIC_SITE_URL: BASE_URL,
  BETTER_AUTH_SECRET: "e2e-secret-long-enough-to-sign-a-session",
  INGEST_TOKEN: "e2e-ingest-token-long-enough-to-pass",
  ADMIN_EMAIL: "admin@ofertastunja.test",
  ADMIN_PASSWORD: "e2e-admin-password",
};

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/setup.ts",
  // One worker: every spec shares a database, and approval changes what the
  // listing spec counts.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "list" : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    locale: "es-CO",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // `start` only serves a build; on a clean checkout there is no .next yet.
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 180_000,
    env: E2E_ENV,
  },
});
