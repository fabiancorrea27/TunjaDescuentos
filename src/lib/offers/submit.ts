import { prisma } from "@/lib/db";
import { dateKeyInBogota } from "@/lib/dates";
import type { OfferSubmission } from "@/lib/offers/submission";

export async function findSubmittableRestaurant(
  cityId: string,
  id: string,
): Promise<{ id: string } | null> {
  return prisma.restaurant.findUnique({
    where: {
      id,
      cityId,
      moderation: "approved",
      archivedAt: null,
      city: { archivedAt: null },
    },
    select: { id: true },
  });
}

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

// A submitted offer has no Instagram post behind it, so shortcode and url stay
// null, and the restaurant already exists: this writes one row and never creates
// one.
export async function saveSubmission(
  restaurantId: string,
  data: OfferSubmission,
): Promise<void> {
  // publishedAt is a date column: pin the Bogotá day to UTC midnight so the
  // stored date cannot shift.
  const today = new Date(`${dateKeyInBogota()}T00:00:00.000Z`);

  await prisma.offer.create({
    data: {
      id: crypto.randomUUID(),
      restaurantId,
      title: data.title,
      description: data.description,
      // The public column holds only what the offer says: the contact used to be
      // appended here, publishing a private phone or email once approved.
      conditions: data.conditions,
      contact: data.contact,
      // The value of the checkbox is not stored: this timestamp is the record
      // that the authorization happened, which is what the law asks for.
      consentedAt: new Date(),
      type: data.type,
      value: data.value,
      validFrom: toDate(data.validFrom),
      validTo: toDate(data.validTo),
      publishedAt: today,
      shortcode: null,
      url: null,
      confidence: 1,
      source: "form",
      moderation: "pending",
    },
  });
}
