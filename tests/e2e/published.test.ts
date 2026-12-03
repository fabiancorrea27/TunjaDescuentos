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
  await expect(card.getByRole("heading", { level: 2 })).toHaveText(
    "Promo activa de café, corregida",
  );

  await page.goto("/");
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
  await page.goto("/");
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
  await expect(page.getByText("4 ofertas publicadas.")).toBeVisible();

  await page.goto("/");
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
  await expect(entry).toContainText("Aprobó la oferta e2e-pending");
});
