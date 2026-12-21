import { expect, test } from "@playwright/test";

import { ready, resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

test("keeps public pages inside a 320px viewport without horizontal scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });

  for (const path of [
    "/",
    "/enviar",
    "/agregar-restaurante",
    "/oferta/e2e-active",
    "/restaurantes/e2e-cafe",
    "/admin/login",
  ]) {
    await page.goto(path);
    await ready(page);

    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      body: document.body.scrollWidth,
    }));

    expect(widths.scroll, path).toBeLessThanOrEqual(widths.client);
    expect(widths.body, path).toBeLessThanOrEqual(widths.client);
  }
});
