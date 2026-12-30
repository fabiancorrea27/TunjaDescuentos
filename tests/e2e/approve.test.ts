import { expect, test } from "@playwright/test";

import { E2E_ENV } from "../../playwright.config";
import { ready, resetDatabase } from "./reset";

const pendingTitle = "Café de cortesía en la tarde";

test.beforeEach(resetDatabase);

test("signs the admin in, approves an offer and publishes it", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await ready(page);

  await page.getByLabel("Email").fill(E2E_ENV.ADMIN_EMAIL);
  await page.getByLabel("Contraseña").fill(E2E_ENV.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Cola de moderación" }),
  ).toBeVisible();

  const pending = page.getByRole("listitem").filter({ hasText: pendingTitle });
  await expect(pending).toBeVisible();

  await pending.getByRole("button", { name: "Aprobar" }).click();

  const toast = page.locator("[popover]");
  await expect(toast).toBeVisible();
  await expect(toast).toContainText("Oferta aprobada.");
  await expect(page.getByText("No hay ofertas pendientes.")).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: pendingTitle }),
  ).toHaveCount(0);

  await page.goto("/tunja");
  await expect(
    page.getByRole("region", { name: "Ofertas vigentes" }),
  ).toContainText(pendingTitle);
});

test("asks before rejecting a pending offer", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await ready(page);

  await page.getByLabel("Email").fill(E2E_ENV.ADMIN_EMAIL);
  await page.getByLabel("Contraseña").fill(E2E_ENV.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();

  const pending = page.getByRole("listitem").filter({ hasText: pendingTitle });
  await expect(pending).toBeVisible();

  await pending.getByRole("button", { name: "Rechazar" }).click();
  const dialog = page.getByRole("dialog", { name: "¿Rechazar esta oferta?" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(pendingTitle);

  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();
  await expect(pending).toBeVisible();

  await pending.getByRole("button", { name: "Rechazar" }).click();
  await dialog.getByRole("button", { name: "Rechazar oferta" }).click();

  const toast = page.locator("[popover]");
  await expect(toast).toBeVisible();
  await expect(toast).toContainText("Oferta rechazada.");
  await expect(page.getByText("No hay ofertas pendientes.")).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: pendingTitle }),
  ).toHaveCount(0);
});

test("refuses the panel without a session", async ({ page }) => {
  await page.goto("/admin/ofertas");

  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("rejects wrong credentials without leaking whether the account exists", async ({
  page,
}) => {
  await page.goto("/admin/login");
  await ready(page);

  await page.getByLabel("Email").fill("nadie@ofertastunja.test");
  await page.getByLabel("Contraseña").fill("una-clave-cualquiera");
  await page.getByRole("button", { name: "Entrar" }).click();

  // The id, not the role: `alert` takes no name from its content and Next
  // injects a route announcer with the same role.
  await expect(page.locator("#sign-in-error")).toHaveText(
    "Email o contraseña incorrectos.",
  );
  await expect(page).toHaveURL(/\/admin\/login$/);
});
