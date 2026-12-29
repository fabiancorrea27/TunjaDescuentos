import { expect, test } from "@playwright/test";

import { ready, resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

test("groups what starts in the next seven days by day", async ({ page }) => {
  await page.goto("/tunja/proximas-ofertas");
  await ready(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Próximas ofertas en Tunja" }),
  ).toBeVisible();
  await expect(
    page.getByText("1 oferta empieza en los próximos siete días"),
  ).toBeVisible();

  const day = page.getByRole("region", { name: /Ofertas que empiezan el/ });
  await expect(day.getByRole("article")).toHaveCount(1);
  await expect(day).toContainText("Promo que empieza pronto");
});

test("offers the filters present in the week, and only those", async ({ page }) => {
  await page.goto("/tunja/proximas-ofertas");
  await ready(page);

  const categories = page.getByRole("navigation", {
    name: "Filtrar por categoría",
  });

  // Only the offer that starts in the window feeds these options.
  await expect(categories.getByRole("link", { name: "Parrilla" })).toBeVisible();
  await expect(categories.getByRole("link", { name: "Cafetería" })).toHaveCount(0);

  await categories.getByRole("link", { name: "Parrilla" }).click();
  await expect(page).toHaveURL(/\/tunja\/proximas-ofertas\?categoria=parrilla/);
  await expect(page.getByRole("article")).toHaveCount(1);
});

test("drops a filter that does not exist this week instead of failing", async ({
  page,
}) => {
  // `cafetería` exists but not this week: the parser drops it, as the spec asks.
  await page.goto("/tunja/proximas-ofertas?categoria=cafeter%C3%ADa&zona=Centro");
  await ready(page);

  await expect(
    page.getByText("1 oferta empieza en los próximos siete días"),
  ).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(1);
});

test("redirects the old /semana URL to the Tunja week view", async ({ page }) => {
  await page.goto("/semana?categoria=parrilla");
  await ready(page);

  await expect(page).toHaveURL(
    /\/tunja\/proximas-ofertas\?categoria=parrilla$/,
  );
  await expect(
    page.getByRole("heading", { level: 1, name: "Próximas ofertas en Tunja" }),
  ).toBeVisible();
});

test("keeps the footer at the bottom when the list is short", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1200 });
  await page.goto("/tunja/proximas-ofertas");
  await ready(page);

  const gap = await page.evaluate(() => {
    const footer = document.querySelector("footer");
    if (footer === null) {
      return null;
    }
    return Math.round(window.innerHeight - footer.getBoundingClientRect().bottom);
  });

  expect(gap).not.toBeNull();
  expect(gap ?? Infinity).toBeLessThanOrEqual(1);
});
