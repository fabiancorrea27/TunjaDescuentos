import { spawnSync } from "node:child_process";

import type { Page } from "@playwright/test";

import { E2E_ENV } from "../../playwright.config";

// Reseed per test: the approval spec publishes an offer the listing spec counts,
// and the submit spec spends the rate limit.
export function resetDatabase(): void {
  const result = spawnSync("npx", ["tsx", "tests/e2e/fixtures.ts"], {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...E2E_ENV },
  });

  if (result.status !== 0) {
    throw new Error("Could not reseed the e2e database.");
  }
}

// `networkidle` is not enough: React attaches handlers a beat later and eats a
// click that lands early, so the run fails one time in three. `__next_f` is the
// global Next writes in its client bootstrap, after hydration.
export async function ready(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(() => "__next_f" in window, undefined, {
    timeout: 15_000,
  });
}
