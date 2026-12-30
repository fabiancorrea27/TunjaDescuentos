import { expect, test, type Page } from "@playwright/test";

import { E2E_ENV } from "../../playwright.config";
import { ready, resetDatabase } from "./reset";

test.beforeEach(resetDatabase);

const ingestToken = "e2e-ingest-token-long-enough-to-pass";

function payload(overrides: Record<string, unknown> = {}) {
  return {
    offers: [
      {
        username: "parrillae2e",
        shortcode: "NEWPOST123",
        url: "https://www.instagram.com/p/NEWPOST123/",
        title: "2x1 en costillas",
        description: "Dos porciones de costillas al precio de una.",
        conditions: "Solo en el local.",
        type: "two_for_one",
        value: "2x1",
        validFrom: "2026-01-01",
        validTo: "2026-12-31",
        publishedAt: "2026-01-01",
        confidence: 0.9,
        needsReview: false,
        evidence: {
          shortcode: "NEWPOST123",
          caption: "2x1 en costillas",
          signals: ["2x1"],
        },
        ...overrides,
      },
    ],
  };
}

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

test("refuses a missing ingest token", async ({ request }) => {
  const response = await request.post("/api/ingest", { data: payload() });

  expect(response.status()).toBe(401);
});

test("refuses requests after the ingest rate limit", async ({ request }) => {
  const headers = { authorization: `Bearer ${ingestToken}` };

  for (let attempt = 1; attempt <= 60; attempt += 1) {
    const response = await request.post("/api/ingest", {
      headers,
      data: {},
    });

    expect(response.status()).toBe(400);
  }

  const throttled = await request.post("/api/ingest", {
    headers,
    data: {},
  });

  expect(throttled.status()).toBe(429);
});

test("refuses an ingest payload whose shortcode would break the sitemap", async ({
  request,
}) => {
  const response = await request.post("/api/ingest", {
    headers: { authorization: `Bearer ${ingestToken}` },
    data: payload({ shortcode: "x</loc></url><url><loc>https://evil.example/x" }),
  });

  expect(response.status()).toBe(400);
  expect(JSON.stringify(await response.json())).toContain("shortcode");
});

test("refuses a non-web url in an ingest payload", async ({ request }) => {
  const response = await request.post("/api/ingest", {
    headers: { authorization: `Bearer ${ingestToken}` },
    data: payload({ url: "javascript:alert(1)" }),
  });

  expect(response.status()).toBe(400);
});

test("accepts a normal payload and stores it unapproved", async ({ request }) => {
  const response = await request.post("/api/ingest", {
    headers: { authorization: `Bearer ${ingestToken}` },
    data: payload(),
  });

  expect(response.status()).toBe(202);
  expect(await response.json()).toEqual({
    accepted: 1,
    updated: 0,
    conflicts: 0,
    rejected: 0,
    unknownAccounts: [],
  });
});

// The offer-count cap bounds how many offers arrive, not how large the request
// is: oversized bodies are refused before they are buffered and parsed.
test("refuses a body larger than the limit before reading it", async ({
  request,
}) => {
  const huge = "x".repeat(2 * 1024 * 1024 + 1024);
  const response = await request.post("/api/ingest", {
    headers: {
      authorization: `Bearer ${ingestToken}`,
      "content-type": "application/json",
      "content-length": String(huge.length),
    },
    data: huge,
  });

  expect(response.status()).toBe(413);
});

test("refuses an oversized body even when the declared length is a lie", async ({
  request,
}) => {
  // A caller can claim a small length and still send a large body, so the stream
  // itself is metered: 3 MB declared as 1 KB.
  const body = JSON.stringify({
    offers: Array.from({ length: 1 }, () => ({
      ...payload().offers[0],
      description: "d".repeat(3 * 1024 * 1024),
    })),
  });

  const response = await request.post("/api/ingest", {
    headers: {
      authorization: `Bearer ${ingestToken}`,
      "content-type": "application/json",
      "content-length": "1024",
    },
    data: body,
  });

  expect(response.status()).toBe(413);
});

test("still accepts the largest payload the scraper can legitimately send", async ({
  request,
}) => {
  // 200 offers, every capped field at the contract limit: about 1.1 MB, which
  // must not be caught by the 2 MB body cap.
  const limits = { title: 120, description: 400, conditions: 300, value: 80, caption: 2200 };
  const offers = Array.from({ length: 200 }, (_, index) => ({
    ...payload().offers[0],
    shortcode: `SC${index}`,
    url: `https://www.instagram.com/p/SC${index}/`,
    title: "t".repeat(limits.title),
    description: "d".repeat(limits.description),
    conditions: "c".repeat(limits.conditions),
    value: "v".repeat(limits.value),
    evidence: {
      shortcode: `SC${index}`,
      caption: "x".repeat(limits.caption),
      signals: Array.from({ length: 32 }, () => "s".repeat(64)),
    },
  }));

  const response = await request.post("/api/ingest", {
    headers: { authorization: `Bearer ${ingestToken}` },
    data: { offers },
  });

  expect(response.status()).toBe(202);
  expect(await response.json()).toEqual({
    accepted: 200,
    updated: 0,
    conflicts: 0,
    rejected: 0,
    unknownAccounts: [],
  });
});

// A re-run that changes the text of an approved offer must send it back to the
// queue instead of republishing it behind the moderator's decision.
test("sends a changed approved offer back to the queue", async ({
  page,
  request,
}) => {
  const first = await request.post("/api/ingest", {
    headers: { authorization: `Bearer ${ingestToken}` },
    data: payload(),
  });
  expect(first.status()).toBe(202);

  await signIn(page);
  const card = page
    .getByRole("listitem")
    .filter({ hasText: "2x1 en costillas" });
  await card.getByRole("button", { name: "Aprobar" }).click();
  // The queue keeps its own fixture offer, so wait for this one to go.
  await expect(
    page.getByRole("listitem").filter({ hasText: "2x1 en costillas" }),
  ).toHaveCount(0);

  await page.goto("/tunja");
  await expect(
    page.getByRole("region", { name: "Ofertas vigentes" }),
  ).toContainText("2x1 en costillas");

  // Re-ingest with different text: the decision reopens, so the new text is
  // not published.
  const second = await request.post("/api/ingest", {
    headers: { authorization: `Bearer ${ingestToken}` },
    data: payload({ title: "2x1 en costillas, solo hoy" }),
  });
  expect(second.status()).toBe(202);

  await page.goto("/tunja");
  await expect(
    page.getByRole("region", { name: "Ofertas vigentes" }),
  ).not.toContainText("2x1 en costillas, solo hoy");
  await expect(
    page.getByRole("region", { name: "Ofertas vigentes" }),
  ).not.toContainText("2x1 en costillas");

  // It is waiting in the queue, as a pending decision.
  await page.goto("/admin");
  await expect(
    page.getByRole("listitem").filter({ hasText: "2x1 en costillas, solo hoy" }),
  ).toBeVisible();
});
