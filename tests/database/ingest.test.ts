import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db";
import { ingestOffers } from "@/lib/offers/ingest";
import type { IngestOffer } from "@/lib/offers/ingest-payload";
import { resetDatabase, seedCatalog } from "./helpers";

const account = "papapaaydemo";

function incoming(overrides: Partial<IngestOffer> = {}): IngestOffer {
  return {
    username: account,
    shortcode: "REALSHORTCODE",
    url: "https://www.instagram.com/p/REALSHORTCODE/",
    title: "2x1 en hamburguesas",
    description: "Dos hamburguesas al precio de una.",
    conditions: "Solo en el local.",
    type: "two_for_one",
    value: "2x1",
    validFrom: "2026-11-06",
    validTo: "2026-11-13",
    publishedAt: "2026-11-06",
    confidence: 0.9,
    needsReview: false,
    evidence: {
      shortcode: "REALSHORTCODE",
      caption: "2x1 en hamburguesas",
      signals: ["2x1"],
    },
    ...overrides,
  };
}

beforeEach(async () => {
  await resetDatabase(prisma);
  await seedCatalog(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("ingestOffers against the real database", () => {
  it("creates the row once and leaves the same row on a second run", async () => {
    expect(await ingestOffers([incoming()])).toEqual({
      accepted: 1,
      updated: 0,
      conflicts: 0,
      rejected: 0,
      unknownAccounts: [],
    });
    // The second run changes nothing a visitor reads, so it refreshes the row
    // rather than adding an offer.
    expect(await ingestOffers([incoming()])).toEqual({
      accepted: 0,
      updated: 1,
      conflicts: 0,
      rejected: 0,
      unknownAccounts: [],
    });

    expect(
      await prisma.offer.count({ where: { shortcode: "REALSHORTCODE" } }),
    ).toBe(1);
  });

  it("derives the id from the shortcode, so the same post never forks into two rows", async () => {
    await ingestOffers([incoming()]);

    expect(
      await prisma.offer.findUnique({
        where: { id: "REALSHORTCODE-0" },
        select: { shortcode: true },
      }),
    ).toEqual({ shortcode: "REALSHORTCODE" });
  });

  it("sends a changed offer back to the queue instead of republishing it", async () => {
    await ingestOffers([incoming()]);

    await prisma.offer.update({
      where: { shortcode: "REALSHORTCODE" },
      data: {
        moderation: "approved",
        reviewedBy: "admin-1",
        reviewedAt: new Date("2026-11-07T10:00:00Z"),
      },
    });

    const second = await ingestOffers([
      incoming({ title: "2x1 en hamburguesas, hoy" }),
    ]);

    const row = await prisma.offer.findUniqueOrThrow({
      where: { shortcode: "REALSHORTCODE" },
    });

    // A rewrite of published text is a conflict, not an acceptance: the row
    // reopened and a person has to approve what will be shown.
    expect(second).toEqual({
      accepted: 0,
      updated: 0,
      conflicts: 1,
      rejected: 0,
      unknownAccounts: [],
    });
    // The new text is stored, but it is not published: the decision reopens so
    // a person approves the text that will actually be shown.
    expect(row.title).toBe("2x1 en hamburguesas, hoy");
    expect(row.moderation).toBe("pending");
    expect(row.reviewedBy).toBeNull();
    expect(row.reviewedAt).toBeNull();
  });

  it("records the rewrite in the audit log", async () => {
    await ingestOffers([incoming()]);

    const approved = await prisma.offer.update({
      where: { shortcode: "REALSHORTCODE" },
      data: {
        moderation: "approved",
        reviewedBy: "admin-1",
        reviewedAt: new Date("2026-11-07T10:00:00Z"),
      },
    });

    await ingestOffers([incoming({ title: "2x1 en hamburguesas, hoy" })]);

    const entries = await prisma.auditLog.findMany({
      where: { entityId: approved.id },
    });

    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ action: "edit", userEmail: "scraper@instagram" });
  });

  it("leaves an approval alone when the re-run changes nothing visible", async () => {
    await ingestOffers([incoming()]);

    await prisma.offer.update({
      where: { shortcode: "REALSHORTCODE" },
      data: {
        moderation: "approved",
        reviewedBy: "admin-1",
        reviewedAt: new Date("2026-11-07T10:00:00Z"),
      },
    });

    // Same text, new confidence: only the scraper's own signal moved.
    const second = await ingestOffers([incoming({ confidence: 0.4 })]);

    const row = await prisma.offer.findUniqueOrThrow({
      where: { shortcode: "REALSHORTCODE" },
    });

    expect(second).toEqual({
      accepted: 0,
      updated: 1,
      conflicts: 0,
      rejected: 0,
      unknownAccounts: [],
    });
    expect(row.moderation).toBe("approved");
    expect(row.reviewedBy).toBe("admin-1");
    expect(row.confidence).toBe(0.4);
    expect(await prisma.auditLog.count()).toBe(0);
  });

  it("rejects an account nobody added, and writes nothing for it", async () => {
    const before = await prisma.offer.count();

    expect(
      await ingestOffers([incoming({ username: "cuenta_que_no_existe" })]),
    ).toEqual({
      accepted: 0,
      updated: 0,
      conflicts: 0,
      rejected: 1,
      unknownAccounts: ["cuenta_que_no_existe"],
    });
    expect(await prisma.offer.count()).toBe(before);
  });

  it("names each unknown account once, even when several offers share it", async () => {
    const result = await ingestOffers([
      incoming({ username: "cuenta_que_no_existe", shortcode: "A1" }),
      incoming({ username: "cuenta_que_no_existe", shortcode: "A2" }),
    ]);

    expect(result.rejected).toBe(2);
    expect(result.unknownAccounts).toEqual(["cuenta_que_no_existe"]);
  });

  // An archived restaurant is invisible, so writing offers into it would be work
  // nobody could ever read. Reported like an unknown account instead.
  it("treats an archived restaurant's account as unknown", async () => {
    await prisma.restaurant.update({
      where: { account },
      data: { archivedAt: new Date() },
    });

    const before = await prisma.offer.count();

    expect(await ingestOffers([incoming()])).toEqual({
      accepted: 0,
      updated: 0,
      conflicts: 0,
      rejected: 1,
      unknownAccounts: [account],
    });
    expect(await prisma.offer.count()).toBe(before);
  });

  it("stores the dates at UTC midnight, so the day cannot shift later", async () => {
    await ingestOffers([incoming()]);

    const row = await prisma.offer.findUniqueOrThrow({
      where: { shortcode: "REALSHORTCODE" },
    });

    expect(row.validFrom.toISOString()).toBe("2026-11-06T00:00:00.000Z");
    expect(row.validTo.toISOString()).toBe("2026-11-13T00:00:00.000Z");
  });

  it("lets the unique index refuse a second row for the same shortcode", async () => {
    await ingestOffers([incoming()]);
    const row = await prisma.offer.findUniqueOrThrow({
      where: { shortcode: "REALSHORTCODE" },
    });

    await expect(
      prisma.offer.create({
        data: {
          id: "SQUATTER-0",
          restaurantId: row.restaurantId,
          title: "Otra",
          description: "Otra",
          conditions: "Otra",
          type: "discount",
          value: "10%",
          validFrom: row.validFrom,
          validTo: row.validTo,
          publishedAt: row.publishedAt,
          shortcode: "REALSHORTCODE",
          confidence: 1,
          source: "instagram",
        },
      }),
    ).rejects.toThrow();
  });
});
