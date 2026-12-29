import { expect, test } from "@playwright/test";

import { E2E_ENV } from "../../playwright.config";
import { ready, resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

async function fillRestaurant(
  page: import("@playwright/test").Page,
  name: string,
  account: string,
  consent = true,
): Promise<void> {
  await page.goto("/tunja/agregar-restaurante");
  await ready(page);

  await page.getByLabel("Nombre").fill(name);
  await page.getByLabel("Categoría").selectOption("parrilla");
  await page.getByLabel("Barrio").selectOption("maldonado");
  await page.getByLabel("Cuenta de Instagram").fill(account);

  if (consent) {
    await page
      .getByRole("checkbox", { name: /política de privacidad/i })
      .check();
  }
}

async function signIn(page: import("@playwright/test").Page): Promise<void> {
  await page.goto("/admin/login");
  await ready(page);
  await page.getByLabel("Email").fill(E2E_ENV.ADMIN_EMAIL);
  await page.getByLabel("Contraseña").fill(E2E_ENV.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();

  // The sign-in sets the cookie and lands on the queue; navigating before that
  // races back to the login screen and the page never shows the proposal.
  await expect(
    page.getByRole("heading", { level: 1, name: "Cola de moderación" }),
  ).toBeVisible();
}

async function openPending(
  page: import("@playwright/test").Page,
  name: string,
): Promise<import("@playwright/test").Locator> {
  await page.goto("/admin/restaurantes");
  await ready(page);

  const card = page.getByRole("listitem").filter({ hasText: name });
  await card.getByText("Revisar y aprobar").click();

  return card;
}

async function approveRestaurant(
  page: import("@playwright/test").Page,
  name: string,
): Promise<void> {
  await signIn(page);
  const card = await openPending(page, name);

  await card.getByRole("button", { name: "Aprobar restaurante" }).click();

  const toast = page.locator("[popover]");
  await expect(toast).toBeVisible();
  await expect(toast).toContainText("Restaurante aprobado.");
  // The proposal section is gone once nothing is pending.
  await expect(
    page.getByRole("heading", { name: "Propuestos por visitantes" }),
  ).toHaveCount(0);
}

// The checkbox is the authorization itself: without it the proposal must not be
// written, and the form has to say so without losing what was typed.
test("requires accepting the privacy policy", async ({ page }) => {
  await fillRestaurant(page, "Panadería E2E", "panaderiae2e", false);

  await page.getByRole("button", { name: "Enviar restaurante" }).click();

  await expect(
    page.getByText("Debes aceptar la política de privacidad."),
  ).toBeVisible();
  await expect(page.getByLabel("Nombre")).toHaveValue("Panadería E2E");

  await page
    .getByRole("checkbox", { name: /política de privacidad/i })
    .check();
  await page.getByRole("button", { name: "Enviar restaurante" }).click();
  await expect(page).toHaveURL("/tunja/agregar-restaurante/gracias");
});

// A visitor can only propose: the restaurant must not be readable until an admin
// approves it, not by the directory and not by guessing its URL.
test("accepts a proposed restaurant and leaves it waiting for approval", async ({
  page,
}) => {
  await fillRestaurant(page, "Panadería E2E", "panaderiae2e");

  await page.getByRole("button", { name: "Enviar restaurante" }).click();

  await expect(page).toHaveURL("/tunja/agregar-restaurante/gracias");
  await expect(page.getByRole("status")).toContainText(
    "Recibimos tu restaurante",
  );

  await page.goto("/tunja/restaurantes");
  await expect(page.getByRole("main")).not.toContainText("Panadería E2E");

  await page.goto("/tunja/restaurantes/panaderia-e2e");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "No encontramos esta página",
  );
});

test("publishes the restaurant once an admin approves it", async ({ page }) => {
  await fillRestaurant(page, "Panadería E2E", "panaderiae2e");
  await page.getByRole("button", { name: "Enviar restaurante" }).click();
  await expect(page).toHaveURL("/tunja/agregar-restaurante/gracias");

  await approveRestaurant(page, "Panadería E2E");

  await page.goto("/tunja/restaurantes");
  await expect(page.getByRole("main")).toContainText("Panadería E2E");

  await page.goto("/tunja/restaurantes/panaderia-e2e");
  await expect(
    page.getByRole("heading", { level: 1, name: "Panadería E2E" }),
  ).toBeVisible();
});

test("keeps what was typed when the proposal comes back with an error", async ({
  page,
}) => {
  await fillRestaurant(page, "La Mona", "cuenta-invalida!!");

  await page.getByRole("button", { name: "Enviar restaurante" }).click();

  await expect(
    page.getByText(
      "La cuenta solo admite letras, números, puntos y guiones bajos.",
    ),
  ).toBeVisible();

  await expect(page.getByLabel("Nombre")).toHaveValue("La Mona");
  await expect(page.getByLabel("Categoría")).toHaveValue("parrilla");
  await expect(page.getByLabel("Barrio")).toHaveValue("maldonado");
  await expect(page.getByLabel("Cuenta de Instagram")).toHaveValue(
    "cuenta-invalida!!",
  );

  // Fixing the one invalid field is enough to submit without retyping the rest.
  await page.getByLabel("Cuenta de Instagram").fill("lamona");
  await page.getByRole("button", { name: "Enviar restaurante" }).click();
  await expect(page).toHaveURL("/tunja/agregar-restaurante/gracias");
});

// The review form resets when its action settles, so a failed correction used to
// wipe everything the moderator had typed.
test("keeps the moderator's correction when approval comes back with an error", async ({
  page,
}) => {
  await fillRestaurant(page, "Panadería E2E", "panaderiae2e");
  await page.getByRole("button", { name: "Enviar restaurante" }).click();
  await expect(page).toHaveURL("/tunja/agregar-restaurante/gracias");

  await signIn(page);
  const card = await openPending(page, "Panadería E2E");

  await card.getByLabel("Nombre").fill("Panadería E2E corregida");
  await card.getByLabel("Identificador").fill("slug invalido!");
  await card.getByRole("button", { name: "Aprobar restaurante" }).click();

  await expect(
    card.getByText(
      "Usa minúsculas, números y guiones; sin espacios ni acentos.",
    ),
  ).toBeVisible();
  await expect(card.getByLabel("Nombre")).toHaveValue("Panadería E2E corregida");
  await expect(card.getByLabel("Identificador")).toHaveValue("slug invalido!");
});

test("links the new form from the restaurants page", async ({ page }) => {
  await page.goto("/tunja");
  await expect(
    page.getByRole("link", { name: "Agrega tu restaurante" }),
  ).toHaveCount(0);

  await page.goto("/tunja/restaurantes");
  await expect(
    page.getByRole("link", { name: "Agrega tu restaurante" }),
  ).toBeVisible();
});
