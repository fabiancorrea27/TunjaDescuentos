import { expect, test } from "@playwright/test";

import { E2E_ENV } from "../../playwright.config";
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

async function fillOffer(
  page: import("@playwright/test").Page,
  contact: string,
  title: string,
  consent = true,
): Promise<void> {
  await page.goto("/enviar");
  await ready(page);

  await page.getByLabel("Restaurante").selectOption("e2e-parrilla");
  await page.getByLabel("Email o teléfono").fill(contact);
  await page.getByLabel("Título de la oferta").fill(title);
  await page
    .getByLabel("Descripción")
    .fill("Una porción de cortesía con cada pedido del día.");
  await page.getByLabel("Condiciones").fill("Solo para consumo en el local.");
  await page.getByLabel("Tipo de promoción").selectOption("freebie");
  await page.getByLabel("Valor de la oferta").fill("Una porción");
  await page.getByLabel("Empieza el").fill(ymd(0));
  await page.getByLabel("Termina el").fill(ymd(30));

  if (consent) {
    await page
      .getByRole("checkbox", { name: /política de privacidad/i })
      .check();
  }
}

async function approveNewest(
  page: import("@playwright/test").Page,
  title: string,
): Promise<void> {
  await page.goto("/admin/login");
  await ready(page);
  await page.getByLabel("Email").fill(E2E_ENV.ADMIN_EMAIL);
  await page.getByLabel("Contraseña").fill(E2E_ENV.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Cola de moderación" }),
  ).toBeVisible();

  const card = page.getByRole("listitem").filter({ hasText: title });
  await card.getByRole("button", { name: "Aprobar" }).click();
  // The queue keeps its own fixture offer, so wait for the approved one to go,
  // not for an empty queue.
  await expect(
    page.getByRole("listitem").filter({ hasText: title }),
  ).toHaveCount(0);
}

// The form promises "No lo publicamos". The contact used to be appended to the
// conditions, so approving a submission published a private phone or email.
test("never publishes the submitter's contact on the offer page", async ({
  page,
}) => {
  const contact = "3005550199";
  const title = "Empanada de cortesía";

  await fillOffer(page, contact, title);
  await page.getByRole("button", { name: "Enviar oferta" }).click();
  await expect(page).toHaveURL("/enviar/gracias");

  await approveNewest(page, title);

  await page.goto("/");
  const card = page.getByRole("article").filter({ hasText: title });
  await card.getByRole("link", { name: title }).click();

  await expect(page.getByText("Solo para consumo en el local.")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(contact);
  await expect(page.locator("body")).not.toContainText("Contacto:");
});

test("accepts an offer from a restaurant and leaves it waiting for approval", async ({
  page,
}) => {
  await page.goto("/enviar");
  await ready(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Envía tu oferta" }),
  ).toBeVisible();

  await page.getByLabel("Restaurante").selectOption("e2e-parrilla");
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
  await page
    .getByRole("checkbox", { name: /política de privacidad/i })
    .check();

  await page.getByRole("button", { name: "Enviar oferta" }).click();

  // A redirect to a confirmation page, so the outcome renders the same with and
  // without JavaScript and a reload cannot resubmit.
  await expect(page).toHaveURL("/enviar/gracias");
  await expect(page.getByRole("status")).toContainText("Recibimos tu oferta");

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

  await expect(page.getByText("Elige tu restaurante.")).toBeVisible();
  await expect(page.getByRole("status")).toHaveCount(0);
});

// The checkbox is the authorization itself: without it the offer must not be
// written, and the form has to say so without losing what was typed.
test("requires accepting the privacy policy", async ({ page }) => {
  await fillOffer(page, "3001234567", "Promo sin autorización", false);

  await page.getByRole("button", { name: "Enviar oferta" }).click();

  await expect(
    page.getByText("Debes aceptar la política de privacidad."),
  ).toBeVisible();
  await expect(page.getByLabel("Título de la oferta")).toHaveValue(
    "Promo sin autorización",
  );

  await page
    .getByRole("checkbox", { name: /política de privacidad/i })
    .check();
  await page.getByRole("button", { name: "Enviar oferta" }).click();
  await expect(page).toHaveURL("/enviar/gracias");
});

// A form action resets uncontrolled fields when it settles, so a rejected
// submission used to leave every field empty and the sender retyped everything.
test("keeps what was typed when the submission comes back with an error", async ({
  page,
}) => {
  await page.goto("/enviar");
  await ready(page);

  await page.getByLabel("Restaurante").selectOption("e2e-parrilla");
  await page.getByLabel("Email o teléfono").fill("3001234567");
  await page.getByLabel("Título de la oferta").fill("Yuca frita de cortesía");
  await page
    .getByLabel("Descripción")
    .fill("Una porción de yuca frita con cada pedido del día.");
  await page.getByLabel("Condiciones").fill("Válido hasta agotar existencias.");
  await page.getByLabel("Tipo de promoción").selectOption("freebie");
  await page.getByLabel("Valor de la oferta").fill("Una yuca");
  // Both dates in the past: the range itself is valid, so only the "cannot end
  // in the past" rule fires and the form comes back with an error while
  // everything else has to survive.
  await page.getByLabel("Empieza el").fill(ymd(-10));
  await page.getByLabel("Termina el").fill(ymd(-5));
  await page
    .getByRole("checkbox", { name: /política de privacidad/i })
    .check();

  await page.getByRole("button", { name: "Enviar oferta" }).click();

  await expect(page.getByText("La oferta no puede terminar en el pasado.")).toBeVisible();

  await expect(page.getByLabel("Título de la oferta")).toHaveValue(
    "Yuca frita de cortesía",
  );
  await expect(page.getByLabel("Descripción")).toHaveValue(
    "Una porción de yuca frita con cada pedido del día.",
  );
  await expect(page.getByLabel("Condiciones")).toHaveValue(
    "Válido hasta agotar existencias.",
  );
  await expect(page.getByLabel("Email o teléfono")).toHaveValue("3001234567");
  await expect(page.getByLabel("Valor de la oferta")).toHaveValue("Una yuca");
  await expect(page.getByLabel("Restaurante")).toHaveValue("e2e-parrilla");
  await expect(page.getByLabel("Tipo de promoción")).toHaveValue("freebie");
  await expect(page.getByLabel("Empieza el")).toHaveValue(ymd(-10));

  // And fixing the one field is enough to submit, without retyping the rest.
  await page.getByLabel("Termina el").fill(ymd(30));
  await page.getByRole("button", { name: "Enviar oferta" }).click();
  await expect(page).toHaveURL("/enviar/gracias");
  await expect(page.getByRole("status")).toContainText("Recibimos tu oferta");
});
