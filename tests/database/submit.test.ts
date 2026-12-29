import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/lib/db";
import { dateKeyInBogota } from "@/lib/dates";
import {
  findSubmittableRestaurant,
  saveSubmission,
} from "@/lib/offers/submit";
import type { OfferSubmission } from "@/lib/offers/submission";
import { resetDatabase, seedCatalog } from "./helpers";

const tomorrow = dateKeyInBogota(new Date(Date.now() + 86_400_000));
const nextWeek = dateKeyInBogota(new Date(Date.now() + 7 * 86_400_000));

const submission: OfferSubmission = {
  restaurantId: "wok-andino",
  contact: "3001234567",
  title: "Bebida gratis con el menú",
  description: "Limonada natural sin costo con el menú del día.",
  conditions: "Solo para consumo en el local.",
  type: "freebie",
  value: "Limonada gratis",
  validFrom: tomorrow,
  validTo: nextWeek,
  consent: "on",
};

beforeEach(async () => {
  await resetDatabase(prisma);
  await seedCatalog(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
});

// The contact is only for the moderator to reply. It used to be appended to the
// conditions, so approving published a private contact on the offer page.
describe("saveSubmission", () => {
  it("keeps the contact out of the published conditions", async () => {
    await saveSubmission(submission.restaurantId, submission);

    const row = await prisma.offer.findFirstOrThrow({
      where: { title: submission.title },
    });

    expect(row.conditions).toBe(submission.conditions);
    expect(row.conditions).not.toContain(submission.contact);
  });

  it("stores the contact in its own column so the moderator can reply", async () => {
    await saveSubmission(submission.restaurantId, submission);

    const row = await prisma.offer.findFirstOrThrow({
      where: { title: submission.title },
    });

    expect(row.contact).toBe(submission.contact);
  });

  it("records when the submitter accepted the privacy policy", async () => {
    await saveSubmission(submission.restaurantId, submission);

    const row = await prisma.offer.findFirstOrThrow({
      where: { title: submission.title },
    });

    expect(row.consentedAt).not.toBeNull();
  });

  it("keeps the offer unapproved, so nothing is published without review", async () => {
    await saveSubmission(submission.restaurantId, submission);

    const row = await prisma.offer.findFirstOrThrow({
      where: { title: submission.title },
    });

    expect(row.moderation).toBe("pending");
  });
});

describe("findSubmittableRestaurant", () => {
  it("returns an approved, non-archived restaurant", async () => {
    expect(
      await findSubmittableRestaurant("tunja", submission.restaurantId),
    ).toEqual({
      id: submission.restaurantId,
    });
  });

  it("hides an archived restaurant", async () => {
    await prisma.restaurant.update({
      where: { id: submission.restaurantId },
      data: { archivedAt: new Date() },
    });

    expect(
      await findSubmittableRestaurant("tunja", submission.restaurantId),
    ).toBeNull();
  });

  it("hides a restaurant from another city", async () => {
    expect(
      await findSubmittableRestaurant("bogota", submission.restaurantId),
    ).toBeNull();
  });

  it.each(["pending", "rejected"] as const)(
    "hides a %s restaurant",
    async (moderation) => {
      await prisma.restaurant.update({
        where: { id: submission.restaurantId },
        data: { moderation },
      });

      expect(
        await findSubmittableRestaurant("tunja", submission.restaurantId),
      ).toBeNull();
    },
  );
});
