import { spawnSync } from "node:child_process";

import { expect, test } from "@playwright/test";
import { E2E_ENV } from "../../playwright.config";
import { resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

test("escapes a title containing markup so it cannot close the script tag", async ({
  page,
}) => {
  const added = spawnSync("npx", ["tsx", "tests/e2e/markup-offer.ts"], {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...E2E_ENV },
  });
  expect(added.status).toBe(0);

  const html = await (await page.request.get("/tunja/oferta/e2e-markup")).text();

  const block = html.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  expect(block).not.toBeNull();

  const body = block![1];
  // The tag survives as data, not as markup: `<` is written as \u003c.
  expect(body).toContain("\\u003c/script>");
  expect(body).not.toContain("</script>");
  expect(() => JSON.parse(body.replace(/\\u003c/g, "<"))).not.toThrow();
  expect(html).not.toContain("<b>hack</b>");
});
