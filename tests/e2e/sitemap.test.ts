import { expect, test } from "@playwright/test";

import { resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

// XML for a crawler, not a page for a person: checked over HTTP, not rendered.
test("lists the public pages, the restaurants and the offers that are still running", async ({
  request,
}) => {
  const response = await request.get("/sitemap.xml");

  expect(response.status()).toBe(200);
  const xml = await response.text();

  expect(xml).toContain("<loc>http://localhost:3100/</loc>");
  expect(xml).toContain("<loc>http://localhost:3100/proximas-ofertas</loc>");
  expect(xml).toContain("<loc>http://localhost:3100/restaurantes</loc>");
  expect(xml).toContain("<loc>http://localhost:3100/enviar</loc>");
  expect(xml).toContain(
    "<loc>http://localhost:3100/agregar-restaurante</loc>",
  );
  expect(xml).toContain(
    "<loc>http://localhost:3100/restaurantes/e2e-cafe</loc>",
  );
  expect(xml).toContain("<loc>http://localhost:3100/oferta/e2e-active</loc>");
});

test("leaves out an offer nobody approved, so a crawler is not sent to a 404", async ({
  request,
}) => {
  const xml = await (await request.get("/sitemap.xml")).text();

  // Pending has no public page. One that starts later does, so it belongs here.
  expect(xml).not.toContain("e2e-pending");
  expect(xml).toContain("<loc>http://localhost:3100/oferta/e2e-soon</loc>");
});

test("carries no lastmod, which would be a guess the crawler learns to ignore", async ({
  request,
}) => {
  const xml = await (await request.get("/sitemap.xml")).text();

  expect(xml).not.toContain("<lastmod>");
});

test("marks the home page as the one worth ranking", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();

  const entries = xml
    .split("<url>")
    .filter((entry) => entry.includes("<loc>"));
  const home = entries.filter((entry) =>
    entry.includes("<loc>http://localhost:3100/</loc>"),
  );

  expect(home).toHaveLength(1);
  expect(home[0]).toContain("<priority>1</priority>");

  const others = entries.filter((entry) => !entry.includes("<loc>http://localhost:3100/</loc>"));
  expect(others.length).toBeGreaterThan(0);
  for (const entry of others) {
    expect(entry).toContain("<priority>0.6</priority>");
  }
});

// The serializer does not XML-escape a <loc> and the id comes from the database,
// so the segment is encoded first: markup in a shortcode can no longer forge an
// entry or break the document.
test("emits only well-formed loc values, with every path segment encoded", async ({
  request,
}) => {
  const body = await (await request.get("/sitemap.xml")).text();

  const locs = [...body.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  expect(locs.length).toBeGreaterThan(0);

  for (const loc of locs) {
    expect(loc).toMatch(/^https?:\/\//);
    // A raw metacharacter here is exactly what broke the document.
    expect(loc).not.toContain("<");
    expect(loc).not.toContain(">");
    expect(loc).not.toContain("&");
  }
});
