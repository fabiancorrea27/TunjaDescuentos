import { expect, test } from "@playwright/test";

import { ready, resetDatabase } from "./reset";

// Clears the submission rate limit too, which runs out after three attempts
// from the same "unknown" address.
test.beforeEach(resetDatabase);

function ymd(offset: number): string {
  const now = new Date();
  const day = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  day.setUTCDate(day.getUTCDate() + offset);
  return day.toISOString().slice(0, 10);
}

test("accepts an offer from a restaurant and leaves it waiting for approval", async ({
  page,
}) => {
  await page.goto("/enviar");
  await ready(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Envía tu oferta" }),
  ).toBeVisible();

  await page.getByLabel("Nombre del restaurante").fill("Panadería E2E");
  await page.getByLabel("Tipo de comida").fill("panadería");
  await page.getByLabel("Zona").fill("Centro");
  await page.getByLabel("Email o teléfono").fill("3001234567");
  await page.getByLabel("Título de la oferta").fill("Pan dulce de cortesía");
  await page
    .getByLabel("Descripción")
    .fill("Un pan dulce de cortesía con cada compra del día.");
  await page.getByLabel("Condiciones").fill("Válido hasta agotar existencias.");
  await page.getByLabel("Tipo de promoción").selectOption("freebie");
  await page.getByLabel("Valor de la oferta").fill("Un pan dulce");
  await page.getByLabel("Empieza el").fill(ymd(0));
  await page.getByLabel("Termina el").fill(ymd(30));

  await page.getByRole("button", { name: "Enviar oferta" }).click();

  const confirmation = page.getByRole("status");
  await expect(confirmation).toContainText("Recibimos tu oferta");
  await expect(page.getByLabel("Nombre del restaurante")).toHaveCount(0);

  await page.goto("/");
  await expect(
    page.getByRole("region", { name: "Ofertas vigentes" }),
  ).not.toContainText("Pan dulce de cortesía");
});

test("explains what is missing instead of submitting an empty form", async ({
  page,
}) => {
  await page.goto("/enviar");
  await ready(page);

  await page.getByRole("button", { name: "Enviar oferta" }).click();

  await expect(page.getByText("Escribe el nombre del restaurante.")).toBeVisible();
  await expect(page.getByRole("status")).toHaveCount(0);
});
