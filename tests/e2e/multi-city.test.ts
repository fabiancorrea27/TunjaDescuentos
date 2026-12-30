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

test("the landing lists the cities and each city has its own page", async ({
  page,
}) => {
  await page.goto("/");
  await ready(page);

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Ofertas y descuentos de restaurantes en Colombia",
    }),
  ).toBeVisible();

  for (const name of ["Tunja", "Bogotá", "Medellín"]) {
    await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
  }

  await page.getByRole("link", { name: "Bogotá", exact: true }).click();
  await ready(page);
  await expect(page).toHaveURL("/bogota");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Ofertas de restaurantes en Bogotá",
    }),
  ).toBeVisible();

  await page.goto("/tunja");
  await ready(page);
  await page.locator("summary").filter({ hasText: "Tunja" }).click();
  await page.getByRole("link", { name: "Medellín", exact: true }).click();
  await ready(page);
  await expect(page).toHaveURL("/medellin");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Ofertas de restaurantes en Medellín",
    }),
  ).toBeVisible();
});

test("shows a loading indicator while a city is loading", async ({ page }) => {
  await page.route(/\/tunja(?:\?.*)?$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2_000));
    await route.continue();
  });

  await page.goto("/");
  await page.waitForFunction(() => "__next_f" in window);

  await page.getByRole("link", { name: "Tunja", exact: true }).click({
    noWaitAfter: true,
  });

  await expect(
    page.getByLabel("Cargando ofertas de Tunja"),
  ).toBeVisible();
  await expect(page).toHaveURL("/tunja");
});

test("scopes the forms and detail pages to their city", async ({ page, request }) => {
  await page.goto("/bogota/enviar");
  await ready(page);
  await expect(
    page.getByRole("heading", { level: 1, name: "Envía tu oferta" }),
  ).toBeVisible();
  await expect(page.getByLabel("Restaurante")).toBeVisible();
  await expect(
    page.getByLabel("Restaurante").locator("option", { hasText: "Parrilla E2E" }),
  ).toHaveCount(0);

  for (const path of [
    "/bogota/oferta/e2e-active",
    "/bogota/restaurantes/e2e-cafe",
    "/no-existe",
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
  }
});

test("redirects legacy URLs to Tunja with a real 301 and keeps the query", async ({
  request,
}) => {
  const cases: Array<[string, string]> = [
    ["/semana", "/tunja/proximas-ofertas"],
    ["/proximas-ofertas?categoria=parrilla", "/tunja/proximas-ofertas?categoria=parrilla"],
    ["/restaurantes", "/tunja/restaurantes"],
    ["/restaurantes/e2e-cafe", "/tunja/restaurantes/e2e-cafe"],
    ["/oferta/e2e-active", "/tunja/oferta/e2e-active"],
    ["/enviar", "/tunja/enviar"],
    ["/agregar-restaurante", "/tunja/agregar-restaurante"],
  ];

  for (const [source, destination] of cases) {
    const response = await request.get(source, { maxRedirects: 0 });
    expect(response.status(), source).toBe(301);
    const location = response.headers()["location"] ?? "";
    const resolved = new URL(location, "http://localhost:3100");
    expect(resolved.pathname + resolved.search, source).toBe(destination);
  }
});

test("the admin can create and archive a city with audit", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/ubicaciones");
  await ready(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Ubicaciones" }),
  ).toBeVisible();
  for (const name of ["Tunja", "Bogotá", "Medellín"]) {
    await expect(
      page.getByRole("listitem").filter({ hasText: name }).first(),
    ).toBeVisible();
  }

  const tabs = page.getByRole("navigation", {
    name: "Secciones de ubicaciones",
  });
  await tabs.getByRole("link", { name: "Zonas" }).click();
  await expect(page).toHaveURL(/seccion=zonas/);
  await expect(
    page.getByRole("heading", { name: "Zonas de Tunja" }),
  ).toBeVisible();

  const citySelect = page.getByRole("combobox", {
    name: "Ciudad",
    exact: true,
  });
  await citySelect.selectOption("bogota");
  await expect(page).toHaveURL(/seccion=zonas/);
  await expect(page).toHaveURL(/ciudad=bogota/);
  await expect(
    page.getByRole("heading", { name: "Zonas de Bogotá" }),
  ).toBeVisible();
  await citySelect.selectOption("medellin");
  await expect(page).toHaveURL(/ciudad=medellin/);
  await expect(
    page.getByRole("heading", { name: "Zonas de Medellín" }),
  ).toBeVisible();
  await citySelect.selectOption("tunja");
  await expect(page).toHaveURL(/ciudad=tunja/);
  await expect(
    page.getByRole("heading", { name: "Zonas de Tunja" }),
  ).toBeVisible();

  await tabs.getByRole("link", { name: "Ciudades" }).click();
  await expect(page).toHaveURL(/\/admin\/ubicaciones$/);

  await page.getByText("Agregar ciudad", { exact: true }).click();
  const form = page.getByRole("form", { name: "Crear ciudad" });
  await form.getByLabel("Identificador").fill("prueba-e2e");
  await form.getByLabel("Nombre").fill("Ciudad Prueba");
  await form.getByLabel("Departamento").fill("Boyacá");
  await form.getByRole("button", { name: "Crear ciudad" }).click();

  await expect(form.getByRole("status")).toHaveText("Guardado.");
  const toast = page.locator("[popover]");
  await expect(toast).toBeVisible();
  await expect(toast).toContainText("Ciudad creada.");
  const row = page
    .getByRole("listitem")
    .filter({ hasText: "Ciudad Prueba" })
    .first();
  await expect(row).toBeVisible();

  await page.goto("/admin/ubicaciones?seccion=zonas&ciudad=prueba-e2e");
  await ready(page);
  await expect(
    page.getByRole("heading", { name: "Zonas de Ciudad Prueba" }),
  ).toBeVisible();

  await page.getByText("Agregar zona", { exact: true }).click();
  const zoneForm = page.getByRole("form", { name: "Crear zona" });
  await zoneForm.getByLabel("Identificador").fill("centro");
  await zoneForm.getByLabel("Nombre").fill("Centro");
  await zoneForm.getByRole("button", { name: "Crear zona" }).click();
  await expect(zoneForm.getByRole("status")).toHaveText("Guardado.");
  await expect(page.locator("[popover]")).toContainText("Zona creada.");
  await expect(
    page.getByRole("listitem").filter({ hasText: "Centro" }).first(),
  ).toBeVisible();

  await tabs.getByRole("link", { name: "Barrios" }).click();
  await expect(page).toHaveURL(/seccion=barrios/);
  await expect(page).toHaveURL(/ciudad=prueba-e2e/);
  await expect(
    page.getByRole("heading", { name: "Barrios de Ciudad Prueba" }),
  ).toBeVisible();

  await page.getByText("Agregar barrio", { exact: true }).click();
  const neighbourhoodForm = page.getByRole("form", { name: "Crear barrio" });
  await neighbourhoodForm.getByLabel("Zona").selectOption("centro");
  await neighbourhoodForm.getByLabel("Identificador").fill("parque");
  await neighbourhoodForm.getByLabel("Nombre").fill("Parque");
  await neighbourhoodForm.getByRole("button", { name: "Crear barrio" }).click();
  await expect(neighbourhoodForm.getByRole("status")).toHaveText("Guardado.");
  await expect(page.locator("[popover]")).toContainText("Barrio creado.");
  await expect(
    page.getByRole("listitem").filter({ hasText: "Parque" }).first(),
  ).toBeVisible();

  await tabs.getByRole("link", { name: "Ciudades" }).click();
  await expect(page).toHaveURL(/\/admin\/ubicaciones$/);
  const cityRow = page
    .getByRole("listitem")
    .filter({ hasText: "Ciudad Prueba" })
    .first();
  await expect(cityRow).toBeVisible();
  await cityRow.getByRole("button", { name: "Archivar" }).click();
  await expect(page.locator("[popover]")).toContainText("Ciudad archivada.");
  await expect(cityRow.getByText("Archivada")).toBeVisible();

  const response = await page.goto("/prueba-e2e");
  expect(response?.status()).toBe(404);
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Ciudad Prueba" })).toHaveCount(0);
});
