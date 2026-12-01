import { prisma } from "@/lib/db";
import type { IngestOffer } from "@/lib/offers/ingest-payload";

export type IngestResult = {
  accepted: number;
  rejected: number;
};

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

// The offer id is derived from the shortcode so the same post always lands on
// the same row, even if the upsert creates it. Using the shortcode itself keeps
// it readable when someone has to look at the table by hand.
function offerId(shortcode: string): string {
  return `${shortcode}-0`;
}

// Upsert keyed on shortcode, never on title or date: Instagram returns pinned
// posts out of order, so a re-run can see the same post at a different position.
// A re-run must not duplicate rows and must not reset a decision a moderator
// already made, which is why moderation is set on create and left alone on
// update.
export async function ingestOffers(
  offers: readonly IngestOffer[],
): Promise<IngestResult> {
  let accepted = 0;
  let rejected = 0;

  for (const offer of offers) {
    const restaurant = await prisma.restaurant.findUnique({
      where: { account: offer.username },
      select: { id: true },
    });

    // An account nobody has added to the catalogue cannot be guessed at: the
    // offer would need an invented restaurant, category and zone.
    if (restaurant === null) {
      rejected += 1;
      continue;
    }

    const data = {
      restaurantId: restaurant.id,
      title: offer.title,
      description: offer.description,
      conditions: offer.conditions,
      type: offer.type,
      value: offer.value,
      validFrom: toDate(offer.validFrom),
      validTo: toDate(offer.validTo),
      publishedAt: toDate(offer.publishedAt),
      url: offer.url,
      confidence: offer.confidence,
      needsReview: offer.needsReview,
      source: "instagram" as const,
    };

    await prisma.offer.upsert({
      where: { shortcode: offer.shortcode },
      create: {
        id: offerId(offer.shortcode),
        shortcode: offer.shortcode,
        moderation: "pending",
        ...data,
      },
      update: data,
    });

    accepted += 1;
  }

  return { accepted, rejected };
}
