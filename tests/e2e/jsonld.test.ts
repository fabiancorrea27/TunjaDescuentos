import { expect, test } from "@playwright/test";

import { ready, resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

type Node = Record<string, unknown>;

// Read from the served HTML, not from the builder: this is what proves the
// component rendered and the escaping held.
async function jsonLd(page: import("@playwright/test").Page): Promise<Node[]> {
  const blocks = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();

  return blocks.map((block) => JSON.parse(block) as Node);
}

test("the global layout exposes the WebSite entity", async ({ page }) => {
  await page.goto("/");
  await ready(page);

  const blocks = await jsonLd(page);
  const site = blocks.find((block) => block["@type"] === "WebSite");

  expect(site).toMatchObject({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "MordisCO",
    alternateName: "Ofertas y descuentos de restaurantes en Colombia",
    url: "http://localhost:3100/",
    inLanguage: "es-CO",
  });
});

test("the city home page describes its list with an ItemList in order", async ({
  page,
}) => {
  await page.goto("/tunja");
  await ready(page);

  const [data] = await jsonLd(page);

  expect(data["@context"]).toBe("https://schema.org");
  expect(data["@type"]).toBe("ItemList");

  const items = data.itemListElement as Node[];
  expect(items.length).toBeGreaterThan(0);
  expect(items[0]).toMatchObject({ "@type": "ListItem", position: 1 });

  const firstTitle = await page
    .getByRole("region", { name: "Ofertas vigentes" })
    .getByRole("heading", { level: 2 })
    .first()
    .innerText();
  expect(items[0].name).toBe(firstTitle);
  expect(items[0].url).toMatch(/\/tunja\/oferta\//);
});

test("an offer page describes the offer, its window and its seller", async ({
  page,
}) => {
  await page.goto("/tunja/oferta/e2e-active");
  await ready(page);

  const [data] = await jsonLd(page);

  expect(data).toMatchObject({
    "@context": "https://schema.org",
    "@type": "Offer",
    name: "Promo activa de café",
    url: "http://localhost:3100/tunja/oferta/e2e-active",
  });
  expect(data.validFrom).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(data.validThrough).toMatch(/^\d{4}-\d{2}-\d{2}$/);

  expect(data.seller).toMatchObject({
    "@type": "Restaurant",
    name: "Café E2E",
    url: "http://localhost:3100/tunja/restaurantes/e2e-cafe",
    servesCuisine: "cafetería",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Tunja",
      addressRegion: "Boyacá",
      addressCountry: "CO",
    },
    areaServed: "Centro",
  });
});

test("a restaurant page links to its Instagram account", async ({ page }) => {
  await page.goto("/tunja/restaurantes/e2e-parrilla");
  await ready(page);

  const [data] = await jsonLd(page);

  expect(data["@type"]).toBe("Restaurant");
  expect(data.name).toBe("Parrilla E2E");
  expect(data.sameAs).toEqual(["https://www.instagram.com/parrillae2e/"]);
  expect(data.servesCuisine).toBe("parrilla");
});

test("does not invent an Instagram link for a restaurant without one", async ({
  page,
}) => {
  await page.goto("/tunja/restaurantes/e2e-cafe");
  await ready(page);

  const [data] = await jsonLd(page);

  expect(data.name).toBe("Café E2E");
  expect(data).not.toHaveProperty("sameAs");
});

test("writes an ItemList on the week view too", async ({ page }) => {
  await page.goto("/tunja/proximas-ofertas");
  await ready(page);

  const [data] = await jsonLd(page);

  expect(data["@type"]).toBe("ItemList");
  expect((data.itemListElement as Node[])[0].name).toBe(
    "Promo que empieza pronto",
  );
});
