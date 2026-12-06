import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db";
import { createRestaurant, getCatalogRestaurants } from "@/lib/restaurants/repository";
import { resetDatabase } from "./helpers";

const actor = { id: "admin-1", email: "admin@example.com" };

const draft = {
  id: "sabor-local",
  name: "Sabor Local",
  account: "saborlocal",
  category: "parrilla",
  zone: "Centro" as string | null,
};

beforeEach(async () => {
  await resetDatabase(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("createRestaurant", () => {
  it("writes the row so the ingest can find it by account", async () => {
    await createRestaurant(draft, actor);

    const row = await prisma.restaurant.findUniqueOrThrow({
      where: { account: "saborlocal" },
    });

    expect(row).toMatchObject({
      id: "sabor-local",
      name: "Sabor Local",
      category: "parrilla",
      zone: "Centro",
    });
  });

  // The whole point of the screen: a restaurant created here is what makes the
  // next delivery accept offers for that account.
  it("is what lets the ingest match the account afterwards", async () => {
    const before = await prisma.restaurant.findUnique({
      where: { account: "saborlocal" },
    });
    expect(before).toBeNull();

    await createRestaurant(draft, actor);

    const after = await prisma.restaurant.findUnique({
      where: { account: "saborlocal" },
      select: { id: true },
    });
    expect(after).toEqual({ id: "sabor-local" });
  });

  it("records who created it, in the same transaction", async () => {
    await createRestaurant(draft, actor);

    const entries = await prisma.auditLog.findMany({
      where: { entity: "restaurant", entityId: "sabor-local" },
    });

    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      action: "create",
      userEmail: "admin@example.com",
      userId: "admin-1",
    });
  });

  it("stores no account as null, so two restaurants can both have none", async () => {
    await createRestaurant({ ...draft, account: "" }, actor);
    await createRestaurant(
      { ...draft, id: "otro-local", account: "" },
      actor,
    );

    const rows = await prisma.restaurant.findMany({
      where: { account: null },
    });

    expect(rows).toHaveLength(2);
  });

  // The account is unique in the schema because the ingest expects one row per
  // handle; a duplicate has to fail rather than silently shadow.
  it("refuses a second restaurant with the same account", async () => {
    await createRestaurant(draft, actor);

    await expect(
      createRestaurant({ ...draft, id: "sabor-local-2" }, actor),
    ).rejects.toThrow();
  });

  it("refuses a duplicate identifier", async () => {
    await createRestaurant(draft, actor);

    await expect(
      createRestaurant({ ...draft, account: "otracuenta" }, actor),
    ).rejects.toThrow();
  });
});

describe("getCatalogRestaurants", () => {
  it("counts only approved offers, which is what a visitor sees", async () => {
    await createRestaurant(draft, actor);

    await prisma.offer.create({
      data: {
        id: "A-0",
        shortcode: "A",
        restaurantId: "sabor-local",
        title: "Aprobada",
        description: "x",
        conditions: "x",
        type: "combo",
        value: "Combo",
        validFrom: new Date("2026-01-01T00:00:00Z"),
        validTo: new Date("2026-12-31T00:00:00Z"),
        publishedAt: new Date("2026-01-01T00:00:00Z"),
        confidence: 1,
        source: "instagram",
        moderation: "approved",
      },
    });
    await prisma.offer.create({
      data: {
        id: "B-0",
        shortcode: "B",
        restaurantId: "sabor-local",
        title: "Pendiente",
        description: "x",
        conditions: "x",
        type: "combo",
        value: "Combo",
        validFrom: new Date("2026-01-01T00:00:00Z"),
        validTo: new Date("2026-12-31T00:00:00Z"),
        publishedAt: new Date("2026-01-01T00:00:00Z"),
        confidence: 1,
        source: "instagram",
        moderation: "pending",
      },
    });

    const [restaurant] = await getCatalogRestaurants();

    expect(restaurant.activeOffers).toBe(1);
  });
});
