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
  await expect(
    page.getByRole("heading", { level: 1, name: "Cola de moderación" }),
  ).toBeVisible();
}

test("searches and filters the restaurant list", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/restaurantes");
  await ready(page);

  await expect(page.getByRole("listitem")).toHaveCount(3);

  const filters = page.getByRole("form", { name: "Filtrar restaurantes" });
  await filters.getByLabel("Buscar").fill("parrilla");
  await filters.getByRole("button", { name: "Filtrar" }).click();

  await expect(page).toHaveURL(/buscar=parrilla/);
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await expect(
    page.getByRole("listitem").filter({ hasText: "Parrilla E2E" }),
  ).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Café E2E" }),
  ).toHaveCount(0);

  await filters.getByLabel("Buscar").fill("");
  await filters.getByLabel("Categoría").selectOption("cafetería");
  await filters.getByRole("button", { name: "Filtrar" }).click();

  await expect(page).toHaveURL(/categoria=cafeter/);
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await expect(
    page.getByRole("listitem").filter({ hasText: "Café E2E" }),
  ).toBeVisible();

  await filters.getByLabel("Estado").selectOption("archivados");
  await filters.getByRole("button", { name: "Filtrar" }).click();

  await expect(page.getByText("No hay restaurantes con esos filtros.")).toBeVisible();
  await page.getByRole("link", { name: "Ver todos" }).click();
  await expect(page).toHaveURL(/\/admin\/restaurantes$/);
  await expect(page.getByRole("listitem")).toHaveCount(3);
});

test("searches the published offers", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/ofertas");
  await ready(page);

  await expect(page.getByRole("listitem")).toHaveCount(4);

  const filters = page.getByRole("form", {
    name: "Filtrar ofertas publicadas",
  });
  await filters.getByLabel("Buscar").fill("activa");
  await filters.getByRole("button", { name: "Filtrar" }).click();

  await expect(page).toHaveURL(/buscar=activa/);
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await expect(
    page.getByRole("listitem").filter({ hasText: "Promo activa de café" }),
  ).toBeVisible();
  await expect(page.getByText("1 oferta publicada con esa búsqueda.")).toBeVisible();
});

test("searches the moderation queue", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin");
  await ready(page);

  const filters = page.getByRole("form", {
    name: "Filtrar cola de moderación",
  });
  await filters.getByLabel("Buscar").fill("cortesía");
  await filters.getByRole("button", { name: "Filtrar" }).click();

  await expect(page).toHaveURL(/buscar=cortes/);
  await expect(page.getByRole("listitem")).toHaveCount(1);
});
