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

test("creates a restaurant from the panel and it appears in the directory", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/admin/restaurantes");
  await ready(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Restaurantes" }),
  ).toBeVisible();

  await page.getByLabel("Nombre").fill("Sabor Local");
  await page.getByLabel("Categoría").fill("parrilla");
  await page.getByLabel("Zona").fill("Centro");
  await page.getByLabel("Cuenta de Instagram").fill("saborlocal");
  await page.getByLabel("Identificador").fill("sabor-local");
  await page.getByRole("button", { name: "Crear restaurante" }).click();

  await expect(page.getByRole("status")).toContainText("Sabor Local");
  await expect(page.getByText("@saborlocal")).toBeVisible();
});

test("rejects an account that is not a handle, without writing", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/admin/restaurantes");
  await ready(page);

  await page.getByLabel("Nombre").fill("Malo");
  await page.getByLabel("Categoría").fill("parrilla");
  await page.getByLabel("Cuenta de Instagram").fill("cuenta con espacios");
  await page.getByLabel("Identificador").fill("malo");
  await page.getByRole("button", { name: "Crear restaurante" }).click();

  await expect(page.getByText(/solo admite letras/)).toBeVisible();
  await expect(page.getByText("@cuenta con espacios")).toHaveCount(0);
});
