import { expect, test } from "@playwright/test";

import { E2E_ENV } from "../../playwright.config";
import { ready, resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

async function signIn(page: import("@playwright/test").Page): Promise<void> {
  await page.goto("/admin/login");
  await ready(page);
  await page.getByLabel("Email").fill(E2E_ENV.ADMIN_EMAIL);
  await page.getByLabel("Contraseña").fill(E2E_ENV.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Cola de moderación" }),
  ).toBeVisible();
}

test("corrects a published offer and the change reaches the public page", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/admin/ofertas");
  await ready(page);

  const card = page
    .getByRole("listitem")
    .filter({ hasText: "Promo activa de café" });
  await card.getByText("Editar", { exact: true }).click();

  const title = card.getByLabel("Título");
  await expect(title).toHaveValue("Promo activa de café");

  await title.fill("Promo activa de café, corregida");
  await card.getByRole("button", { name: "Guardar cambios" }).click();

  await expect(card.getByRole("status")).toHaveText("Cambios guardados.");
  const toast = page.locator("[popover]");
  await expect(toast).toBeVisible();
  await expect(toast).toContainText("Cambios guardados.");
  await expect(card.getByRole("heading", { level: 2 })).toHaveText(
    "Promo activa de café, corregida",
  );

  await page.goto("/tunja");
  await expect(
    page.getByRole("region", { name: "Ofertas vigentes" }),
  ).toContainText("Promo activa de café, corregida");
});

test("withdraws an offer from the catalogue and restores it afterwards", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/admin/ofertas");
  await ready(page);

  const card = page
    .getByRole("listitem")
    .filter({ hasText: "Promo activa de café" });
  await card.getByRole("button", { name: "Retirar del catálogo" }).click();

  // Wait for the panel to show the write landed; navigating sooner reads the
  // page as it was.
  const toast = page.locator("[popover]");
  await expect(toast).toBeVisible();
  await expect(toast).toContainText("Oferta retirada del catálogo.");
  await expect(page.getByText("3 ofertas publicadas.")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Retiradas del catálogo" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("listitem")
      .filter({ hasText: "Promo activa de café" })
      .getByRole("button", { name: "Restaurar" }),
  ).toBeVisible();

  // Gone from the public catalogue while it is withdrawn.
  await page.goto("/tunja");
  await ready(page);
  await expect(
    page.getByRole("region", { name: "Ofertas vigentes" }),
  ).not.toContainText("Promo activa de café");

  await page.goto("/admin/ofertas");
  await ready(page);
  await page
    .getByRole("listitem")
    .filter({ hasText: "Promo activa de café" })
    .getByRole("button", { name: "Restaurar" })
    .click();
  await expect(page.locator("[popover]")).toContainText("Oferta restaurada.");
  await expect(page.getByText("4 ofertas publicadas.")).toBeVisible();

  await page.goto("/tunja");
  await ready(page);
  await expect(
    page.getByRole("region", { name: "Ofertas vigentes" }),
  ).toContainText("Promo activa de café");
});

test("records who did what in the history", async ({ page }) => {
  await signIn(page);

  await page.goto("/admin/historial");
  await ready(page);
  await expect(
    page.getByText("Todavía no hay cambios registrados."),
  ).toBeVisible();

  await page.goto("/admin");
  await ready(page);
  await page
    .getByRole("listitem")
    .filter({ hasText: "Café de cortesía en la tarde" })
    .getByRole("button", { name: "Aprobar" })
    .click();
  await expect(page.getByText("No hay ofertas pendientes.")).toBeVisible();

  await page.goto("/admin/historial");
  await ready(page);

  const entry = page
    .getByRole("listitem")
    .filter({ hasText: E2E_ENV.ADMIN_EMAIL });
  await expect(entry).toHaveCount(1);
  // By title, not by id: the moderator recognises the offer by its name.
  await expect(entry).toContainText("Aprobó la oferta Café de cortesía en la tarde");
  await expect(entry).not.toContainText("e2e-pending");

  // One approval is one change. The snapshot also carries reviewedBy and
  // reviewedAt, which the header already states; listing them printed the
  // moderator's email twice.
  await expect(entry.locator("dl div")).toHaveCount(1);
  await expect(entry.locator("dt")).toHaveText("Estado:");
  await expect(entry.locator("dd")).toContainText("pendiente");
  await expect(entry.locator("dd")).toContainText("publicada");
  await expect(entry).not.toContainText("reviewedBy");
  await expect(entry).not.toContainText("reviewedAt");
});

test("narrows the published list to one restaurant", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/ofertas");
  await ready(page);

  await expect(page.getByText("4 ofertas publicadas.")).toBeVisible();

  const select = page.getByLabel("Restaurante");
  await select.selectOption({ label: "Parrilla E2E" });
  await page.getByRole("button", { name: "Filtrar" }).click();

  await expect(page).toHaveURL(/restaurante=e2e-parrilla/);
  // Parrilla E2E has two approved offers, one of which has not started yet. The
  // admin lists what is published, not what is currently running.
  await expect(page.getByText("2 ofertas de Parrilla E2E.")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Promo de parrilla" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Promo activa de café" }),
  ).toHaveCount(0);

  // The filter has to survive a reload, so it belongs in the URL.
  await page.reload();
  await ready(page);
  await expect(page.getByLabel("Restaurante")).toHaveValue("e2e-parrilla");
  await expect(page.getByText("2 ofertas de Parrilla E2E.")).toBeVisible();

  await page.getByRole("link", { name: "Quitar filtro" }).click();
  await expect(page.getByText("4 ofertas publicadas.")).toBeVisible();
});
