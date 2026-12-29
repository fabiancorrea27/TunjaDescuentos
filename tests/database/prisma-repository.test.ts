import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { PrismaOfferRepository } from "@/lib/offers/prisma-repository";
import type { PrismaClient } from "@/generated/prisma/client";
import { resetDatabase, seedCatalog, testClient } from "./helpers";

const today = new Date("2026-11-06T12:00:00Z");
const city = "tunja";

const prisma: PrismaClient = testClient();
const reader = new PrismaOfferRepository(prisma);

beforeEach(async () => {
  await resetDatabase(prisma);
  await seedCatalog(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PrismaOfferRepository", () => {
  it("reads the seeded catalogue and turns the stored dates into day strings", async () => {
    const offers = await reader.getAllOffers(city, today);

    expect(offers.length).toBeGreaterThan(0);
    expect(offers[0].validFrom).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("leaves out a pending offer, which is the whole point of the query", async () => {
    const pending = await prisma.offer.findFirstOrThrow({
      where: { moderation: "pending" },
    });

    expect(
      (await reader.getAllOffers(city, today)).some(
        (offer) => offer.id === pending.id,
      ),
    ).toBe(false);
  });

  it("leaves out a withdrawn offer too", async () => {
    const approved = await prisma.offer.findFirstOrThrow({
      where: { moderation: "approved" },
    });

    await prisma.offer.update({
      where: { id: approved.id },
      data: { moderation: "withdrawn" },
    });

    expect(
      await reader.getOfferById(city, approved.id, today),
    ).toBeUndefined();
  });

  it("brings the offer back when it is approved again", async () => {
    const approved = await prisma.offer.findFirstOrThrow({
      where: { moderation: "approved" },
    });

    await prisma.offer.update({
      where: { id: approved.id },
      data: { moderation: "withdrawn" },
    });
    await prisma.offer.update({
      where: { id: approved.id },
      data: { moderation: "approved" },
    });

    expect(
      await reader.getOfferById(city, approved.id, today),
    ).toBeDefined();
  });

  it("runs the validity rule on what the database returned", async () => {
    const offers = await reader.getAllOffers(city, today);
    const expired = "CORRAL2x1-0";

    expect(offers.map((it) => it.status)).toContain("active");
    expect(offers.some((it) => it.id === expired)).toBe(false);
  });

  it("counts only approved offers in the restaurant summary", async () => {
    const summaries = await reader.getRestaurants(city, today);
    const counted = summaries.reduce((sum, it) => sum + it.activeOffers, 0);

    expect(counted).toBe((await reader.getActiveOffers(city, today)).length);
  });

  it("does not leak a restaurant or offer from another city", async () => {
    expect(await reader.getActiveOffers("bogota", today)).toEqual([]);
    expect(await reader.getRestaurants("bogota", today)).toEqual([]);
  });

  it("hides a restaurant whose city is archived", async () => {
    await prisma.city.update({
      where: { id: city },
      data: { archivedAt: new Date() },
    });

    expect(await reader.getActiveOffers(city, today)).toEqual([]);
    expect(await reader.getRestaurants(city, today)).toEqual([]);
  });
});
