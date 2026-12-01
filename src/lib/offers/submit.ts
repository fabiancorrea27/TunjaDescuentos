import { prisma } from "@/lib/db";
import type { OfferSubmission } from "@/lib/offers/submission";

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function slug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// A submitted offer has no Instagram post behind it, so shortcode and url stay
// null; the restaurant is matched by its slug so the same name is not repeated.
export async function saveSubmission(data: OfferSubmission): Promise<void> {
  const restaurantId = slug(data.restaurantName);
  // publishedAt is a date column: pin it to UTC midnight so the day cannot shift.
  const today = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);

  await prisma.$transaction([
    prisma.restaurant.upsert({
      where: { id: restaurantId },
      create: {
        id: restaurantId,
        name: data.restaurantName,
        account: null,
        category: data.category,
        zone: data.zone,
        followers: null,
      },
      update: {},
    }),
    prisma.offer.create({
      data: {
        id: crypto.randomUUID(),
        restaurantId,
        title: data.title,
        description: data.description,
        conditions: `${data.conditions} Contacto: ${data.contact}`,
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
    }),
  ]);
}
