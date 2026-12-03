import { spawnSync } from "node:child_process";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db";
import { catalog } from "./helpers";
import { resetDatabase } from "./helpers";

const databaseUrl = process.env.DATABASE_URL ?? "";

function runSeed(): void {
  const result = spawnSync("npx", ["tsx", "prisma/seed.ts"], {
    stdio: "pipe",
    shell: process.platform === "win32",
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });

  if (result.status !== 0) {
    throw new Error(`seed failed: ${String(result.stderr)}`);
  }
}

beforeEach(async () => {
  await resetDatabase(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("prisma/seed.ts", () => {
  it("fills an empty database with the whole fixture", async () => {
    runSeed();

    expect(await prisma.offer.count()).toBe(catalog.offers.length);
    expect(await prisma.restaurant.count()).toBe(catalog.restaurants.length);
  });

  it("leaves the same rows when it runs twice, which is what makes it safe to repeat", async () => {
    runSeed();
    const first = await prisma.offer.count();

    runSeed();

    expect(first).toBe(catalog.offers.length);
    expect(await prisma.offer.count()).toBe(first);
  });

  it("keeps the same ids on the second run, so references do not break", async () => {
    runSeed();
    const before = await prisma.offer.findMany({
      select: { id: true },
      orderBy: { id: "asc" },
    });

    runSeed();

    expect(before.length).toBe(catalog.offers.length);
    expect(
      await prisma.offer.findMany({
        select: { id: true },
        orderBy: { id: "asc" },
      }),
    ).toEqual(before);
  });

  it("does not touch a decision a moderator already made", async () => {
    runSeed();

    const id = "WOKBebida-0";
    expect(
      await prisma.offer.findUniqueOrThrow({
        where: { id },
        select: { moderation: true },
      }),
    ).toEqual({ moderation: "pending" });

    await prisma.offer.update({ where: { id }, data: { moderation: "approved" } });

    runSeed();

    expect(
      await prisma.offer.findUniqueOrThrow({
        where: { id },
        select: { moderation: true },
      }),
    ).toEqual({ moderation: "approved" });
  });
});
