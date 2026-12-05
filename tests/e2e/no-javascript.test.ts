import { expect, test } from "@playwright/test";

import { resetDatabase } from "./reset";

// The submission form is sent by a server action, which needs React to be
// running. Rather than render fields that cannot submit, the server sends a
// skeleton and the fields arrive after hydration — so with JavaScript off the
// page must show the skeleton, never a half-usable form.
test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test.beforeEach(resetDatabase);

  // A `loading.tsx` used to put these routes behind a Suspense boundary, which
  // shipped the skeleton as the initial HTML and the real content inside
  // `<div hidden>` for a script to swap in. With JavaScript off the swap never
  // happened and every page showed "Cargando ofertas" and nothing else.
  const pages = [
    { path: "/", expected: "Ofertas vigentes" },
    { path: "/semana", expected: "Próximos siete días" },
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
    await page.goto("/enviar", { waitUntil: "domcontentloaded" });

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
});

test.describe("with JavaScript", () => {
  test.beforeEach(resetDatabase);

  test("replaces the skeleton with a working form", async ({ page }) => {
    await page.goto("/enviar");

    await expect(page.getByLabel("Restaurante")).toBeVisible();
    await expect(page.getByTestId("form-skeleton")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Enviar oferta" }),
    ).toBeVisible();
  });
});
