import { expect, test } from "@playwright/test";

import { ready, resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

test("lists every restaurant, including the one with nothing on offer", async ({
  page,
}) => {
  await page.goto("/tunja/restaurantes");
  await ready(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Restaurantes en Tunja" }),
  ).toBeVisible();

  const list = page.getByRole("region", { name: "Restaurantes" });
  await expect(list.getByRole("article")).toHaveCount(3);
  await expect(list).toContainText("Café E2E");
  await expect(list).toContainText("Mercado E2E");
  // The one nobody submitted an offer for still appears, and says so.
  await expect(list).toContainText("Sin ofertas vigentes");
  await expect(list).toContainText("postres · Suárez");
});

test("opens a restaurant and shows only its own offers", async ({ page }) => {
  await page.goto("/tunja/restaurantes");
  await ready(page);

  await page.getByRole("link", { name: "Café E2E" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Café E2E" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/tunja\/restaurantes\/e2e-cafe$/);
  await expect(
    page.getByRole("link", { name: "Volver a restaurantes" }),
  ).toBeVisible();

  const offers = page.getByRole("region", { name: "Ofertas de Café E2E" });
  await expect(offers.getByRole("article")).toHaveCount(2);
  await expect(offers).not.toContainText("Promo de parrilla");
});

test("explains that a restaurant has nothing on offer instead of looking broken", async ({
  page,
}) => {
  await page.goto("/tunja/restaurantes/e2e-vacio");
  await ready(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Mercado E2E" }),
  ).toBeVisible();
  await expect(page.getByText("Sin publicaciones recientes")).toBeVisible();
  await expect(
    page.getByText("Este restaurante no tiene ofertas vigentes ahora."),
  ).toBeVisible();
});

test("answers 404 for a restaurant that is not in the directory", async ({
  page,
}) => {
  const response = await page.goto("/tunja/restaurantes/no-existe");

  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "No encontramos esta página" }),
  ).toBeVisible();
});
