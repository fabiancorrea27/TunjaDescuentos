import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db";
import { offerReader } from "@/lib/offers/repository";
import {
  approveRestaurantSubmission,
  rejectRestaurantSubmission,
} from "@/lib/restaurants/moderation";
import { createRestaurantSubmission } from "@/lib/restaurants/repository";
import type { RestaurantSubmission } from "@/lib/restaurants/submission";
import { resetDatabase } from "./helpers";

const actor = { id: "admin-1", email: "admin@example.com" };

const draft: RestaurantSubmission = {
  name: "La Mona",
  account: "lamona",
  category: "parrilla",
  cityId: "tunja",
  neighbourhood: "maldonado",
  zone: "centro",
  consent: "on",
};

beforeEach(async () => {
  await resetDatabase(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("createRestaurantSubmission", () => {
  it("stores a pending restaurant with a slug derived from the name", async () => {
    await createRestaurantSubmission(draft);

    const row = await prisma.restaurant.findUniqueOrThrow({
      where: { account: "lamona" },
    });

    expect(row).toMatchObject({
      id: "la-mona",
      name: "La Mona",
      category: "parrilla",
      moderation: "pending",
    });
    expect(row.consentedAt).not.toBeNull();
  });

  it("keeps the proposal out of every public read", async () => {
    await createRestaurantSubmission(draft);

    const restaurants = await offerReader.getRestaurants("tunja", new Date());

    expect(restaurants.some((row) => row.id === "la-mona")).toBe(false);
  });

  it("adds a counter when the derived slug is already taken", async () => {
    await createRestaurantSubmission(draft);
    await createRestaurantSubmission({ ...draft, account: "lamona-dos" });

    const ids = (
      await prisma.restaurant.findMany({ select: { id: true } })
    ).map((row) => row.id);

    expect(ids).toContain("la-mona");
    expect(ids).toContain("la-mona-2");
  });

  it("rejects a duplicate account at the database", async () => {
    await createRestaurantSubmission(draft);

    await expect(
      createRestaurantSubmission({ ...draft, name: "Otra Mona" }),
    ).rejects.toThrow();
  });
});

describe("restaurant moderation", () => {
  it("approving makes the restaurant public", async () => {
    await createRestaurantSubmission(draft);
    await approveRestaurantSubmission(
      "la-mona",
      { ...draft, id: "la-mona" },
      actor,
    );

    const restaurants = await offerReader.getRestaurants("tunja", new Date());

    expect(restaurants.some((row) => row.id === "la-mona")).toBe(true);
  });

  it("approving with a corrected slug changes the public id", async () => {
    await createRestaurantSubmission(draft);
    await approveRestaurantSubmission(
      "la-mona",
      { ...draft, id: "la-mona-linda" },
      actor,
    );

    expect(
      await prisma.restaurant.findUnique({ where: { id: "la-mona-linda" } }),
    ).not.toBeNull();
    expect(
      await prisma.restaurant.findUnique({ where: { id: "la-mona" } }),
    ).toBeNull();
  });

  it("rejecting keeps the proposal out of the public read", async () => {
    await createRestaurantSubmission(draft);
    await rejectRestaurantSubmission("la-mona", actor);

    const row = await prisma.restaurant.findUniqueOrThrow({
      where: { id: "la-mona" },
    });
    const restaurants = await offerReader.getRestaurants("tunja", new Date());

    expect(row.moderation).toBe("rejected");
    expect(restaurants.some((entry) => entry.id === "la-mona")).toBe(false);
  });
});
