import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { E2E_ENV } from "../../playwright.config";
import { ready, resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

async function signIn(page: Page): Promise<void> {
  await page.goto("/admin/login");
  await ready(page);
  await page.getByLabel("Email").fill(E2E_ENV.ADMIN_EMAIL);
  await page.getByLabel("Contraseña").fill(E2E_ENV.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Cola de moderación" }),
  ).toBeVisible();
}

// The fixture gives this restaurant the active offer, which is what makes the
// archiving observable on the public page.
const slug = "e2e-parrilla";
const name = "Parrilla E2E";

test("renames a restaurant and the public page follows", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/restaurantes");
  await ready(page);

  const row = page.getByRole("listitem").filter({ hasText: name });
  await row.getByText("Editar", { exact: true }).click();

  const input = row.getByLabel("Nombre");
  await expect(input).toHaveValue(name);

  await input.fill(`${name} Tunja`);
  await row.getByLabel("Cuenta de Instagram").fill("@ParrillaNueva");
  await row.getByLabel("Zona").selectOption("centro");
  await row.getByLabel("Barrio").selectOption("centro");
  await row.getByRole("button", { name: "Guardar cambios" }).click();

  await expect(row.getByRole("status")).toHaveText("Cambios guardados.");
  const toast = page.locator("[popover]");
  await expect(toast).toBeVisible();
  await expect(toast).toContainText("Cambios guardados.");
  await expect(row.getByText(`${name} Tunja`, { exact: true })).toBeVisible();
  await expect(input).toHaveValue(`${name} Tunja`);
  await expect(row.getByLabel("Cuenta de Instagram")).toHaveValue("parrillanueva");
  await expect(row.getByLabel("Barrio")).toHaveValue("centro");
  await expect(row.getByLabel("Zona")).toHaveValue("centro");
  await expect(
    row.getByText("parrilla · Centro · Tunja · @parrillanueva", { exact: true }),
  ).toBeVisible();

  await toast.getByRole("button", { name: "Cerrar" }).click();
  await expect(toast).toHaveCount(0);

  await page.goto(`/tunja/restaurantes/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    `${name} Tunja`,
  );
});

test("archiving a restaurant hides it and its offers everywhere", async ({
  page,
}) => {
  // The offer is live before archiving, or the check below would pass for the
  // wrong reason.
  await page.goto("/tunja");
  await expect(
    page.getByRole("region", { name: "Ofertas vigentes" }),
  ).toContainText(name);

  await signIn(page);
  await page.goto("/admin/restaurantes");
  await ready(page);

  const row = page.getByRole("listitem").filter({ hasText: name });
  await row.getByRole("button", { name: "Archivar" }).click();

  await expect(page.locator("[popover]")).toContainText(
    "Restaurante archivado.",
  );
  await expect(
    page.getByRole("heading", { level: 2, name: "Archivados" }),
  ).toBeVisible();
  await expect(row.getByRole("button", { name: "Desarchivar" })).toBeVisible();

  await page.goto("/tunja");
  await expect(
    page.getByRole("region", { name: "Ofertas vigentes" }),
  ).not.toContainText(name);

  // The detail page 404s instead of rendering a restaurant the catalogue no
  // longer lists.
  const response = await page.goto(`/tunja/restaurantes/${slug}`);
  expect(response?.status()).toBe(404);
});

test("unarchiving brings the offers back", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/restaurantes");
  await ready(page);

  const row = page.getByRole("listitem").filter({ hasText: name });
  await row.getByRole("button", { name: "Archivar" }).click();
  await expect(
    page.getByRole("heading", { level: 2, name: "Archivados" }),
  ).toBeVisible();

  const archivedRow = page
    .getByRole("listitem")
    .filter({ hasText: name });
  await archivedRow.getByRole("button", { name: "Desarchivar" }).click();

  await expect(page.locator("[popover]")).toContainText(
    "Restaurante desarchivado.",
  );
  await expect(
    page.getByRole("heading", { level: 2, name: "Archivados" }),
  ).toHaveCount(0);

  await page.goto("/tunja");
  await expect(
    page.getByRole("region", { name: "Ofertas vigentes" }),
  ).toContainText(name);
});
