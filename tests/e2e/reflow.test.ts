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

test("compacts the mobile header while keeping primary navigation visible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tunja");
  await ready(page);

  const siteHeader = await page.locator("header").first().boundingBox();
  expect(siteHeader).not.toBeNull();
  expect(siteHeader?.height ?? Infinity).toBeLessThan(120);

  const firstOffer = await page.locator("main article").first().boundingBox();
  expect(firstOffer).not.toBeNull();
  expect(firstOffer?.y ?? Infinity).toBeLessThan(500);

  const nav = page.getByRole("navigation", { name: "Secciones del sitio" });
  await expect(nav.getByRole("link")).toHaveCount(3);
  await expect(
    page.getByRole("link", { name: "Envía tu oferta", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Agrega tu restaurante" }),
  ).toHaveCount(0);

  await page.goto("/tunja/restaurantes");
  await ready(page);
  await expect(
    page.getByRole("link", { name: "Agrega tu restaurante" }),
  ).toBeVisible();
});
