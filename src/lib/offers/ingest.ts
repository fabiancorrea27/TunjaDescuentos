import { randomUUID } from "node:crypto";

import { snapshot } from "@/lib/audit/snapshot";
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

// What a visitor can read. A re-run may refresh the scraper's own signals, but
// it may not change any of these on a row a moderator already approved: that
// would publish unreviewed text behind the decision.
type PublishedFields = {
  restaurantId: string;
  title: string;
  description: string;
  conditions: string;
  type: string;
  value: string;
  url: string | null;
  validFrom: Date;
  validTo: Date;
};

function publishedChanged(
  before: PublishedFields,
  after: PublishedFields,
): boolean {
  return (
    before.restaurantId !== after.restaurantId ||
    before.title !== after.title ||
    before.description !== after.description ||
    before.conditions !== after.conditions ||
    before.type !== after.type ||
    before.value !== after.value ||
    before.url !== after.url ||
    before.validFrom.getTime() !== after.validFrom.getTime() ||
    before.validTo.getTime() !== after.validTo.getTime()
  );
}

// Upsert keyed on shortcode, never on title or date: Instagram returns pinned
// posts out of order, so a re-run can see the same post at a different
// position. A re-run must not duplicate rows and must not reset a decision a
// moderator already made. Where those two rules meet the third — nothing
// reaches the public catalogue without review — the decision is reopened
// instead of bypassed.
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

    const existing = await prisma.offer.findUnique({
      where: { shortcode: offer.shortcode },
      select: {
        id: true,
        moderation: true,
        restaurantId: true,
        title: true,
        description: true,
        conditions: true,
        type: true,
        value: true,
        url: true,
        validFrom: true,
        validTo: true,
      },
    });

    if (existing === null) {
      await prisma.offer.create({
        data: {
          id: offerId(offer.shortcode),
          shortcode: offer.shortcode,
          moderation: "pending",
          ...data,
        },
      });
      accepted += 1;
      continue;
    }

    if (existing.moderation === "approved" && publishedChanged(existing, data)) {
      // The text changed after approval. Send it back to the queue and leave a
      // trail, so a rewrite can never be attributed to the earlier reviewer.
      await prisma.$transaction(async (tx) => {
        await tx.offer.update({
          where: { id: existing.id },
          data: {
            ...data,
            moderation: "pending",
            reviewedBy: null,
            reviewedAt: null,
          },
        });

        await tx.auditLog.create({
          data: {
            id: randomUUID(),
            // No user is signed in: the scraper is the actor. Named so the
            // history does not pretend a person made this change.
            userId: "ingest",
            userEmail: "scraper@instagram",
            action: "edit",
            entity: "offer",
            entityId: existing.id,
            before: snapshot({
              moderation: existing.moderation,
              title: existing.title,
              description: existing.description,
              conditions: existing.conditions,
              value: existing.value,
              url: existing.url,
              restaurantId: existing.restaurantId,
              validFrom: existing.validFrom,
              validTo: existing.validTo,
            }),
            after: snapshot({
              moderation: "pending",
              title: data.title,
              description: data.description,
              conditions: data.conditions,
              value: data.value,
              url: data.url,
              restaurantId: data.restaurantId,
              validFrom: data.validFrom,
              validTo: data.validTo,
            }),
          },
        });
      });

      accepted += 1;
      continue;
    }

    // Not published, or approved with nothing a visitor could see changed: the
    // row is still the scraper's to describe, and the decision stands.
    await prisma.offer.update({
      where: { id: existing.id },
      data,
    });
    accepted += 1;
  }

  return { accepted, rejected };
}
