import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db";
import { offerReader } from "@/lib/offers/repository";
import type { RestaurantDraft } from "@/lib/restaurants/draft";
import {
  archiveRestaurant,
  createRestaurant,
  editRestaurant,
  getCatalogRestaurants,
  getScraperAccounts,
  unarchiveRestaurant,
} from "@/lib/restaurants/repository";
import { resetDatabase } from "./helpers";

const actor = { id: "admin-1", email: "admin@example.com" };

// The zone is derived from the neighbourhood by the schema, so the fixtures set
// the neighbourhood and let the derivation produce the bucket.
const draft: RestaurantDraft = {
  id: "sabor-local",
  name: "Sabor Local",
  account: "saborlocal",
  category: "parrilla",
  cityId: "tunja",
  neighbourhood: "maldonado",
  zone: "centro",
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
      neighbourhood: "maldonado",
      zone: "centro",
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

describe("getScraperAccounts", () => {
  it("returns only the accounts a visitor can see, grouped by city", async () => {
    await createRestaurant(draft, actor);
    await createRestaurant({ ...draft, id: "otra", account: "otra" }, actor);
    await createRestaurant(
      { ...draft, id: "bogotana", account: "bogotana", cityId: "bogota" },
      actor,
    );
    await createRestaurant({ ...draft, id: "sin-cuenta", account: "" }, actor);
    await createRestaurant(
      { ...draft, id: "archivado", account: "archivado" },
      actor,
    );
    await archiveRestaurant("archivado", actor);
    await prisma.restaurant.create({
      data: {
        id: "pendiente",
        name: "Pendiente",
        account: "pendiente",
        category: "parrilla",
        cityId: "tunja",
        moderation: "pending",
      },
    });

    expect(await getScraperAccounts()).toEqual([
      { city: "bogota", accounts: ["bogotana"] },
      { city: "tunja", accounts: ["otra", "saborlocal"] },
    ]);
  });
});

const today = new Date("2026-01-15T12:00:00Z");

async function withApprovedOffer(restaurantId: string, id: string): Promise<void> {
  await prisma.offer.create({
    data: {
      id,
      shortcode: id,
      restaurantId,
      title: `Oferta ${id}`,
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
}

describe("editRestaurant", () => {
  it("updates the row and records who did it", async () => {
    await createRestaurant(draft, actor);

    await editRestaurant(
      "sabor-local",
      {
        name: "Sabor Local 2",
        account: "nuevacuenta",
        category: "café",
        cityId: "tunja",
        neighbourhood: null,
        zone: null,
      },
      actor,
    );

    const row = await prisma.restaurant.findUniqueOrThrow({
      where: { id: "sabor-local" },
    });
    expect(row).toMatchObject({
      name: "Sabor Local 2",
      account: "nuevacuenta",
      category: "café",
      neighbourhood: null,
      zone: null,
    });

    const entries = await prisma.auditLog.findMany({
      where: { entity: "restaurant", entityId: "sabor-local", action: "edit" },
    });
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ userEmail: "admin@example.com" });
  });

  it("stores a cleared account as null", async () => {
    await createRestaurant(draft, actor);

    await editRestaurant(
      "sabor-local",
      {
        name: "Sabor Local",
        account: "",
        category: "parrilla",
        cityId: "tunja",
        neighbourhood: "maldonado",
        zone: "centro",
      },
      actor,
    );

    const row = await prisma.restaurant.findUniqueOrThrow({
      where: { id: "sabor-local" },
    });
    expect(row.account).toBeNull();
  });
});

describe("archiving a restaurant", () => {
  // The point of archiving instead of deleting: the restaurant and its offers
  // vanish from every public view at once.
  it("hides the restaurant and its offers from the public catalogue", async () => {
    await createRestaurant(draft, actor);
    await withApprovedOffer("sabor-local", "O-0");

    expect(await offerReader.getActiveOffers("tunja", today)).toHaveLength(1);
    expect(await offerReader.getOfferById("tunja", "O-0", today)).toBeDefined();
    expect(
      await offerReader.getRestaurantBySlug("tunja", "sabor-local", today),
    ).toBeDefined();

    await archiveRestaurant("sabor-local", actor);

    expect(await offerReader.getActiveOffers("tunja", today)).toEqual([]);
    expect(await offerReader.getOfferById("tunja", "O-0", today)).toBeUndefined();
    expect(await offerReader.getRestaurants("tunja", today)).toEqual([]);
    expect(
      await offerReader.getRestaurantBySlug("tunja", "sabor-local", today),
    ).toBeUndefined();
  });

  // Nothing is lost: the rows stay in the database and the ingest still finds
  // them, which is what makes unarchiving a complete undo.
  it("keeps the rows in the database", async () => {
    await createRestaurant(draft, actor);
    await withApprovedOffer("sabor-local", "O-0");

    await archiveRestaurant("sabor-local", actor);

    expect(
      await prisma.restaurant.count({ where: { id: "sabor-local" } }),
    ).toBe(1);
    expect(await prisma.offer.count({ where: { id: "O-0" } })).toBe(1);
  });

  it("marks the directory row as archived", async () => {
    await createRestaurant(draft, actor);

    await archiveRestaurant("sabor-local", actor);

    const [restaurant] = await getCatalogRestaurants();
    expect(restaurant.archived).toBe(true);
  });

  it("records the archiving and the undo", async () => {
    await createRestaurant(draft, actor);

    await archiveRestaurant("sabor-local", actor);
    await unarchiveRestaurant("sabor-local", actor);

    const actions = (
      await prisma.auditLog.findMany({
        where: { entity: "restaurant", entityId: "sabor-local" },
        orderBy: { createdAt: "asc" },
      })
    ).map((entry) => entry.action);

    expect(actions).toEqual(["create", "archive", "unarchive"]);
  });

  it("brings the restaurant and its offers back on unarchive", async () => {
    await createRestaurant(draft, actor);
    await withApprovedOffer("sabor-local", "O-0");

    await archiveRestaurant("sabor-local", actor);
    await unarchiveRestaurant("sabor-local", actor);

    expect(await offerReader.getActiveOffers("tunja", today)).toHaveLength(1);
    expect(
      await offerReader.getRestaurantBySlug("tunja", "sabor-local", today),
    ).toBeDefined();
  });
});
