import { expect, test } from "@playwright/test";

import { ready, resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

async function previewImage(
  page: import("@playwright/test").Page,
  request: import("@playwright/test").APIRequestContext,
): Promise<void> {
  const imageUrl = await page
    .locator('meta[property="og:image"]')
    .getAttribute("content");

  expect(imageUrl).toBeTruthy();
  expect(await page.locator('meta[property="og:image:width"]').getAttribute("content")).toBe("1200");
  expect(await page.locator('meta[property="og:image:height"]').getAttribute("content")).toBe("630");

  const response = await request.get(imageUrl!);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("image/png");

  const body = await response.body();
  expect(body.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
}

test("exposes a generated preview image and Twitter card on the home page", async ({
  page,
  request,
}) => {
  await page.goto("/tunja");
  await ready(page);

  expect(
    await page.locator('meta[name="twitter:card"]').getAttribute("content"),
  ).toBe("summary_large_image");
  await previewImage(page, request);
});

test("gives each offer its own preview image", async ({ page, request }) => {
  await page.goto("/tunja/oferta/e2e-active");
  await ready(page);

  const imageUrl = await page
    .locator('meta[property="og:image"]')
    .getAttribute("content");
  expect(imageUrl).toContain("/tunja/oferta/e2e-active/opengraph-image");
  expect(
    await page.locator('meta[name="twitter:card"]').getAttribute("content"),
  ).toBe("summary_large_image");
  await previewImage(page, request);
});
