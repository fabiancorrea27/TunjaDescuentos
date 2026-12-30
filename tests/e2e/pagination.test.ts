import { spawnSync } from "node:child_process";

import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

import { E2E_ENV } from "../../playwright.config";
import { ready, resetDatabase } from "./reset";

function seedExtras(): void {
  const result = spawnSync("npx", ["tsx", "tests/e2e/pagination-fixtures.ts"], {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...E2E_ENV },
  });

  if (result.status !== 0) {
    throw new Error("Could not seed the pagination fixtures.");
  }
}

test.beforeEach(() => {
  resetDatabase();
  seedExtras();
});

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

test("paginates the public offers and keeps the filters in the links", async ({
  page,
}) => {
  await page.goto("/tunja");
  await ready(page);
  const grid = page.getByRole("region", { name: "Ofertas vigentes" });
  const pagination = page.getByRole("navigation", {
    name: "Paginación de ofertas vigentes",
  });

  await expect(grid.getByRole("article")).toHaveCount(12);
  await expect(pagination.getByText("Página 1 de 2")).toBeVisible();
  await expect(
    pagination.getByRole("link", { name: "Siguiente" }),
  ).toHaveAttribute("href", "/tunja?pagina=2#ofertas-vigentes");

  await pagination.getByRole("link", { name: "Siguiente" }).click();
  await expect(page).toHaveURL(/\/tunja\?pagina=2#ofertas-vigentes$/);
  await expect(grid.getByRole("article")).toHaveCount(2);
  await expect(pagination.getByText("Página 2 de 2")).toBeVisible();
  await expect(pagination.getByText("Siguiente")).toHaveAttribute(
    "aria-disabled",
    "true",
  );

  await page.goto("/tunja?categoria=cafeter%C3%ADa");
  await ready(page);
  await expect(
    page.getByText("13 ofertas vigentes con estos filtros"),
  ).toBeVisible();
  await expect(grid.getByRole("article")).toHaveCount(12);
  const filtered = page.getByRole("navigation", {
    name: "Paginación de ofertas vigentes",
  });
  await expect(
    filtered.getByRole("link", { name: "Siguiente" }),
  ).toHaveAttribute(
    "href",
    "/tunja?categoria=cafeter%C3%ADa&pagina=2#ofertas-vigentes",
  );

  await filtered.getByRole("link", { name: "Siguiente" }).click();
  await expect(page).toHaveURL(
    /\/tunja\?categoria=cafeter%C3%ADa&pagina=2#ofertas-vigentes$/,
  );
  await expect(grid.getByRole("article")).toHaveCount(1);
});

test("paginates the moderation queue and the published offers", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/admin");
  await ready(page);
  await expect(page.getByText("11 ofertas pendientes")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(10);
  const queue = page.getByRole("navigation", {
    name: "Paginación de la cola de moderación",
  });
  await expect(queue.getByText("Página 1 de 2")).toBeVisible();
  await expect(queue.getByText("Mostrando 1–10 de 11")).toBeVisible();
  await expect(queue.getByRole("link", { name: "Página 2" })).toBeVisible();

  await queue.getByRole("link", { name: "Siguiente" }).click();
  await expect(page).toHaveURL(/\/admin\?pagina=2#cola-moderacion$/);
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await expect(
    page
      .getByRole("navigation", {
        name: "Paginación de la cola de moderación",
      })
      .getByText("Página 2 de 2"),
  ).toBeVisible();

  await page.goto("/admin/ofertas");
  await ready(page);
  await expect(page.getByText("15 ofertas publicadas.")).toBeVisible();
  const published = page.getByRole("navigation", {
    name: "Paginación de ofertas publicadas",
  });
  await expect(published.getByText("Página 1 de 2")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(10);

  await published.getByRole("link", { name: "Siguiente" }).click();
  await expect(page).toHaveURL(/\/admin\/ofertas\?pagina=2#ofertas-publicadas$/);
  await expect(page.getByRole("listitem")).toHaveCount(5);
});

test("paginates the admin directory and the history", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/restaurantes");
  await ready(page);
  const directory = page.getByRole("navigation", {
    name: "Paginación del directorio",
  });
  await expect(directory.getByText("Página 1 de 3")).toBeVisible();
  await expect(page.getByText("22 restaurantes.")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(10);
  await expect(
    directory.getByRole("link", { name: "Siguiente" }),
  ).toHaveAttribute(
    "href",
    "/admin/restaurantes?pagina-directorio=2#restaurantes-directorio",
  );

  await directory.getByRole("link", { name: "Siguiente" }).click();
  await expect(page).toHaveURL(
    /\/admin\/restaurantes\?pagina-directorio=2#restaurantes-directorio$/,
  );
  await expect(page.getByRole("listitem")).toHaveCount(10);
  await expect
    .poll(() =>
      page
        .locator("#restaurantes-directorio")
        .evaluate((node) => Math.abs(node.getBoundingClientRect().top)),
    )
    .toBeLessThan(80);

  await page.goto("/admin/historial");
  await ready(page);
  await expect(page.getByText("51 cambios registrados")).toBeVisible();
  const history = page.getByRole("navigation", {
    name: "Paginación del historial de cambios",
  });
  await expect(history.getByText("Página 1 de 2")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(50);

  await history.getByRole("link", { name: "Siguiente" }).click();
  await expect(page).toHaveURL(
    /\/admin\/historial\?pagina=2#historial-cambios$/,
  );
  await expect(page.getByRole("listitem")).toHaveCount(1);
});
