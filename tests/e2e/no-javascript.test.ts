import { expect, test } from "@playwright/test";

import { resetDatabase } from "./reset";

// The form needs React to submit, so the server sends a skeleton until hydration:
// with JavaScript off it must show that skeleton, never a half-usable form.
test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test.beforeEach(resetDatabase);

  // A `loading.tsx` used to put these routes behind a Suspense boundary, shipping
  // the skeleton as the initial HTML with the real content in `<div hidden>`. With
  // JavaScript off the swap never ran and every page showed only "Cargando ofertas".
  const pages = [
    { path: "/", expected: "Ofertas vigentes" },
    { path: "/proximas-ofertas", expected: "Próximas ofertas en Tunja" },
  ] as const;

  for (const { path, expected } of pages) {
    test(`renders ${path} without a loading boundary`, async ({ page }) => {
      await page.goto(path, { waitUntil: "domcontentloaded" });

      await expect(page.getByText(expected).first()).toBeVisible();
      await expect(page.locator('main[aria-busy="true"]')).toHaveCount(0);
      await expect(page.getByText("Cargando ofertas")).toHaveCount(0);
    });
  }

  test("shows the form skeleton instead of an unusable form", async ({ page }) => {
    await page.goto("/tunja/enviar", { waitUntil: "domcontentloaded" });

    // The page itself still renders: heading and explanation are server output.
    await expect(
      page.getByRole("heading", { level: 1, name: "Envía tu oferta" }),
    ).toBeVisible();

    // The form is not there to be filled in and cannot silently fail.
    await expect(page.getByTestId("form-skeleton")).toBeVisible();
    await expect(page.getByLabel("Restaurante")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Enviar oferta" }),
    ).toHaveCount(0);
  });

  test("shows the restaurant form skeleton instead of an unusable form", async ({
    page,
  }) => {
    await page.goto("/tunja/agregar-restaurante", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("heading", { level: 1, name: "Agrega tu restaurante" }),
    ).toBeVisible();

    await expect(page.getByTestId("form-skeleton")).toBeVisible();
    await expect(page.getByLabel("Nombre")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Enviar restaurante" }),
    ).toHaveCount(0);
  });
});

test.describe("with JavaScript", () => {
  test.beforeEach(resetDatabase);

  test("replaces the skeleton with a working form", async ({ page }) => {
    await page.goto("/tunja/enviar");

    await expect(page.getByLabel("Restaurante")).toBeVisible();
    await expect(page.getByTestId("form-skeleton")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Enviar oferta" }),
    ).toBeVisible();
  });

  test("replaces the restaurant skeleton with a working form", async ({
    page,
  }) => {
    await page.goto("/tunja/agregar-restaurante");

    await expect(page.getByLabel("Nombre")).toBeVisible();
    await expect(page.getByTestId("form-skeleton")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Enviar restaurante" }),
    ).toBeVisible();
  });
});
