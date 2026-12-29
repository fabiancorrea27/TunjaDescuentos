import { expect, test } from "@playwright/test";

import { ready, resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

test("lists the offers that are valid today and leaves out the pending and the upcoming", async ({
  page,
}) => {
  await page.goto("/tunja");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Ofertas de restaurantes en Tunja",
    }),
  ).toBeVisible();

  const grid = page.getByRole("region", { name: "Ofertas vigentes" });
  await expect(grid.getByRole("article")).toHaveCount(3);
  await expect(
    grid.getByRole("heading", { level: 2, name: "Promo activa de café" }),
  ).toBeVisible();
  await expect(grid).toContainText("Café E2E · Centro");
  await expect(grid).toContainText("Vence en 2 días");
  await expect(grid).not.toContainText("Café de cortesía en la tarde");
  await expect(grid).not.toContainText("Promo que empieza pronto");
});

test("opens an offer detail page from the list", async ({ page }) => {
  await page.goto("/tunja");
  await ready(page);

  await page.getByRole("link", { name: "Promo activa de café" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Promo activa de café" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Volver a las ofertas de hoy" }),
  ).toBeVisible();
});

test("links an offer back to the Instagram post it came from", async ({ page }) => {
  await page.goto("/tunja");
  await ready(page);

  const card = page
    .getByRole("article")
    .filter({ hasText: "Promo activa de café" });

  const link = card.getByRole("link", { name: "Ver publicación" });
  await expect(link).toHaveAttribute(
    "href",
    "https://www.instagram.com/p/e2eactive/",
  );
  await expect(link).toHaveAttribute("target", "_blank");
  // `noopener` keeps the opened tab from reaching back through window.opener.
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
});

test("gives no source link to an offer that came from the form", async ({
  page,
}) => {
  await page.goto("/tunja");
  await ready(page);

  // A submitted offer has no post behind it, so the link would be a dead end.
  const card = page
    .getByRole("article")
    .filter({ hasText: "Promo por vencer de café" });
  await expect(card.getByRole("link", { name: "Ver publicación" })).toHaveCount(0);
});
