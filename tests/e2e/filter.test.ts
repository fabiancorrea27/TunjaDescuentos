import { expect, test } from "@playwright/test";

import { ready, resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

test("narrows the list by category and by zone", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const grid = page.getByRole("region", { name: "Ofertas vigentes" });

  await page
    .getByRole("navigation", { name: "Filtrar por categoría" })
    .getByRole("link", { name: "Parrilla" })
    .click();

  await expect(page).toHaveURL(/\?categoria=parrilla/);
  // Only what runs today: the third parrilla offer starts in two days.
  await expect(grid.getByRole("article")).toHaveCount(1);
  await expect(grid).toContainText("Promo de parrilla");
  await expect(grid).not.toContainText("Promo activa de café");

  await page
    .getByRole("navigation", { name: "Filtrar por zona" })
    .getByRole("link", { name: "Centro" })
    .click();

  await expect(page).toHaveURL(/categoria=parrilla.*zona=centro/);
  await expect(grid).toContainText("No hay ofertas vigentes con estos filtros.");
});

test("marks the chosen filter and keeps the other one when it changes", async ({
  page,
}) => {
  await page.goto("/?categoria=parrilla");
  await ready(page);

  const categoryNav = page.getByRole("navigation", {
    name: "Filtrar por categoría",
  });
  await expect(categoryNav.getByRole("link", { name: "Parrilla" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  const zoneNav = page.getByRole("navigation", { name: "Filtrar por zona" });
  await expect(zoneNav.getByRole("link", { name: "Norte" })).toHaveAttribute(
    "href",
    "/?categoria=parrilla&zona=norte",
  );

  await zoneNav.getByRole("link", { name: "Norte" }).click();

  await expect(
    page.getByRole("region", { name: "Ofertas vigentes" }),
  ).toContainText("Promo de parrilla");
  await expect(
    page.getByRole("navigation", { name: "Filtrar por categoría" })
      .getByRole("link", { name: "Parrilla" }),
  ).toHaveAttribute("aria-current", "page");
});
