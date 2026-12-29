import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

import { E2E_ENV } from "../../playwright.config";
import { ready, resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

async function signIn(page: Page): Promise<void> {
  await page.goto("/admin/login");
  await ready(page);
  await page.getByLabel("Email").fill(E2E_ENV.ADMIN_EMAIL);
  await page.getByLabel("Contraseña").fill(E2E_ENV.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  // Wait for the panel before navigating anywhere else: a redirect that lands
  // while the session cookie is still being set bounces back to the login.
  await expect(
    page.getByRole("heading", { level: 1, name: "Cola de moderación" }),
  ).toBeVisible();
}

// Each restaurant in the directory now carries its own edit form, so the create
// form is addressed by its accessible name instead of by a bare label. It now
// opens from the “Agregar restaurante” disclosure like the primary action.
function createForm(page: Page) {
  return page.getByRole("form", { name: "Crear restaurante" });
}

async function openCreateForm(page: Page) {
  await page.getByText("Agregar restaurante", { exact: true }).click();
  return createForm(page);
}

test("creates a restaurant from the panel and it appears in the directory", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/admin/restaurantes");
  await ready(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Restaurantes" }),
  ).toBeVisible();

  const form = await openCreateForm(page);
  await form.getByLabel("Nombre").fill("Sabor Local");
  await form.getByLabel("Categoría").selectOption("parrilla");
  await form.getByLabel("Ciudad").selectOption("tunja");
  await form.getByLabel("Barrio").selectOption("maldonado");
  await form.getByLabel("Cuenta de Instagram").fill("saborlocal");
  await form.getByLabel("Identificador").fill("sabor-local");
  await form.getByRole("button", { name: "Crear restaurante" }).click();

  await expect(form.getByRole("status")).toContainText("Sabor Local");
  const toast = page.locator("[popover]");
  await expect(toast).toBeVisible();
  await expect(toast).toContainText("Sabor Local ya está en el directorio.");
  await expect(page.getByText("@saborlocal")).toBeVisible();
});

test("rejects an account that is not a handle, without writing", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/admin/restaurantes");
  await ready(page);

  const form = await openCreateForm(page);
  await form.getByLabel("Nombre").fill("Malo");
  await form.getByLabel("Categoría").selectOption("parrilla");
  await form.getByLabel("Ciudad").selectOption("tunja");
  await form.getByLabel("Cuenta de Instagram").fill("cuenta con espacios");
  await form.getByLabel("Identificador").fill("malo");
  await form.getByRole("button", { name: "Crear restaurante" }).click();

  await expect(form.getByText(/solo admite letras/)).toBeVisible();
  await expect(page.getByText("@cuenta con espacios")).toHaveCount(0);
});
