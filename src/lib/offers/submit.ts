import { prisma } from "@/lib/db";
import type { OfferSubmission } from "@/lib/offers/submission";

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

// A submitted offer has no Instagram post behind it, so shortcode and url stay
// null. The restaurant already exists: the caller resolved its id from the
// catalogue, so this writes one row and never creates a restaurant.
export async function saveSubmission(
  restaurantId: string,
  data: OfferSubmission,
): Promise<void> {
  // publishedAt is a date column: pin it to UTC midnight so the day cannot shift.
  const today = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);

  await prisma.offer.create({
    data: {
      id: crypto.randomUUID(),
      restaurantId,
      title: data.title,
      description: data.description,
      // The public column holds only what the offer itself says. The contact
      // used to be appended here, which published a private phone or email on
      // the offer page as soon as a moderator approved it.
      conditions: data.conditions,
      contact: data.contact,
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
