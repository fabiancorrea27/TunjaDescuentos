import { expect, test } from "@playwright/test";

import { ready, resetDatabase } from "./reset";

const BASE = "http://localhost:3100";

test.beforeEach(resetDatabase);

test("the sitemap pages are crawlable, unique and self-canonical", async ({
  page,
  request,
}) => {
  test.setTimeout(60_000);

  const sitemapResponse = await request.get("/sitemap.xml");
  expect(sitemapResponse.status()).toBe(200);

  const xml = await sitemapResponse.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  expect(locs.length).toBeGreaterThan(0);

  const paths = locs.map((loc) => {
    const url = new URL(loc);
    return url.pathname + url.search;
  });
  expect(new Set(paths).size).toBe(paths.length);

  for (const path of [
    "/",
    "/privacidad",
    "/terminos",
    "/tunja",
    "/tunja/proximas-ofertas",
    "/tunja/restaurantes",
    "/tunja/enviar",
    "/tunja/agregar-restaurante",
  ]) {
    expect(paths).toContain(path);
  }

  const titles = new Map<string, string>();
  const internalLinks = new Set<string>();

  for (const path of paths) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await ready(page);

    const title = (await page.title()).trim();
    expect(title, path).not.toBe("");
    expect(titles.get(title), `duplicate title on ${path}`).toBeUndefined();
    titles.set(title, path);

    const description = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    expect(description?.trim(), path).toBeTruthy();

    const canonical = await page
      .locator('link[rel="canonical"]')
      .getAttribute("href");
    expect(new URL(canonical ?? "", BASE).pathname, path).toBe(
      new URL(path, BASE).pathname,
    );

    const robots = await page
      .locator('meta[name="robots"]')
      .evaluateAll((metas) =>
        metas.map((meta) => meta.getAttribute("content") ?? "").join(" "),
      );
    expect(robots, path).not.toContain("noindex");

    await expect(page.locator("h1"), path).toHaveCount(1);
    expect((await page.locator("h1").innerText()).trim(), path).not.toBe("");

    const hrefs = await page
      .locator("a[href]")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));

    for (const href of hrefs) {
      if (href === "" || href.startsWith("#")) {
        continue;
      }
      const url = new URL(href, new URL(path, BASE));
      if (url.origin !== BASE) {
        continue;
      }
      if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/api")) {
        continue;
      }
      internalLinks.add(url.pathname + url.search);
    }
  }

  for (const link of internalLinks) {
    const response = await request.get(link);
    expect(response.status(), `broken internal link ${link}`).toBeLessThan(400);
  }
});

test("unknown offers and restaurants return a noindex 404", async ({ page }) => {
  for (const path of [
    "/tunja/oferta/no-existe",
    "/tunja/restaurantes/no-existe",
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.locator("h1")).toHaveText("No encontramos esta página");

    const robots = await page
      .locator('meta[name="robots"]')
      .evaluateAll((metas) =>
        metas.map((meta) => meta.getAttribute("content") ?? "").join(" "),
      );
    expect(robots, path).toContain("noindex");
  }
});
