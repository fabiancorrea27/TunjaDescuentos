import { expect, test } from "@playwright/test";

import { ready, resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

test("keeps public pages inside a 320px viewport without horizontal scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });

  for (const [path, hydratedField] of [
    ["/", null],
    ["/enviar", 'input[name="title"]'],
    ["/agregar-restaurante", 'input[name="name"]'],
    ["/oferta/e2e-active", null],
    ["/restaurantes/e2e-cafe", null],
    ["/admin/login", 'input[name="email"]'],
  ] as const) {
    await page.goto(path);
    await ready(page);
    if (hydratedField !== null) {
      await page.waitForSelector(hydratedField, { timeout: 15_000 });
    }

    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      body: document.body.scrollWidth,
    }));

    expect(widths.scroll, path).toBeLessThanOrEqual(widths.client);
    expect(widths.body, path).toBeLessThanOrEqual(widths.client);
  }
});
