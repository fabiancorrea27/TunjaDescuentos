import { expect, test } from "@playwright/test";

import { ready, resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

test("narrows the list by category and by zone", async ({ page }) => {
  await page.goto("/tunja");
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
  await page.goto("/tunja?categoria=parrilla");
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
    "/tunja?categoria=parrilla&zona=norte",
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

test("keeps each filter group on one scrollable row", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tunja");
  await ready(page);

  const categoryNav = page.getByRole("navigation", {
    name: "Filtrar por categoría",
  });
  const categoryTops = await categoryNav.getByRole("link").evaluateAll(
    (links) =>
      links.map((link) => Math.round(link.getBoundingClientRect().top)),
  );
  expect(new Set(categoryTops).size).toBe(1);

  const scroller = categoryNav.locator("ul");
  // The e2e fixture has few categories; narrow the scroller to force overflow.
  await scroller.evaluate((el) => {
    el.style.width = "100px";
  });

  const moreButton = categoryNav.getByRole("button", {
    name: "Ver más categorías",
  });
  await expect(moreButton).toBeVisible();
  await expect(scroller).toHaveClass(/\bmore-end\b/);
  await expect(scroller).not.toHaveClass(/\bmore-start\b/);
  const scrollerBox = await scroller.boundingBox();
  const rightButtonBox = await moreButton.boundingBox();
  expect(scrollerBox).not.toBeNull();
  expect(rightButtonBox).not.toBeNull();
  if (scrollerBox !== null && rightButtonBox !== null) {
    expect(rightButtonBox.y + rightButtonBox.height).toBeLessThanOrEqual(
      scrollerBox.y,
    );
  }
  await moreButton.click();
  await expect
    .poll(() => scroller.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0);
  await expect(scroller).toHaveClass(/\bmore-start\b/);
  await expect(scroller).not.toHaveClass(/\bmore-end\b/);
  await expect(moreButton).toBeHidden();
  const previousButton = categoryNav.getByRole("button", {
    name: "Ver categorías anteriores",
  });
  await expect(previousButton).toBeVisible();
  const leftButtonBox = await previousButton.boundingBox();
  expect(leftButtonBox).not.toBeNull();
  if (leftButtonBox !== null && rightButtonBox !== null) {
    expect(leftButtonBox.x).toBeLessThan(rightButtonBox.x);
  }

  const zoneNav = page.getByRole("navigation", { name: "Filtrar por zona" });
  const zoneTops = await zoneNav.getByRole("link").evaluateAll(
    (links) =>
      links.map((link) => Math.round(link.getBoundingClientRect().top)),
  );
  expect(new Set(zoneTops).size).toBe(1);
});
