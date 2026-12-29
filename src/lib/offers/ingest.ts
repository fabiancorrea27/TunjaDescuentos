import { randomUUID } from "node:crypto";

import { snapshot } from "@/lib/audit/snapshot";
import { prisma } from "@/lib/db";
import type { IngestOffer } from "@/lib/offers/ingest-payload";

export type IngestResult = {
  accepted: number;
  // Rows that already existed and were refreshed without changing what a
  // visitor reads. Separate from `accepted` so a run can say "nothing new".
  updated: number;
  // Published text that changed: it reopens so a reviewer sees the edit before
  // it is live again, which is why it is not counted as an acceptance.
  conflicts: number;
  rejected: number;
  // The Instagram accounts with no restaurant behind them, so the operator
  // knows which ones to add before re-running the delivery.
  unknownAccounts: string[];
};

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

// Derived from the shortcode so the same post always lands on the same row, and
// readable when someone looks at the table by hand.
function offerId(shortcode: string): string {
  return `${shortcode}-0`;
}

// What a visitor can read: a re-run may not change these on an approved row,
// which would publish unreviewed text behind the decision.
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

// Keyed on shortcode, never on title or date: Instagram returns pinned posts out
// of order, so a re-run must neither duplicate rows nor reset a decision. Changed
// text on an approved row reopens it.
export async function ingestOffers(
  offers: readonly IngestOffer[],
): Promise<IngestResult> {
  let accepted = 0;
  let updated = 0;
  let conflicts = 0;
  let rejected = 0;
  const unknownAccounts = new Set<string>();

  for (const offer of offers) {
    // An archived restaurant is deliberately invisible, so it is looked up as if
    // it were absent: otherwise the scraper would keep writing offers nobody can
    // read. It lands in unknownAccounts, which is the operator's cue to either
    // unarchive it or stop tracking the account.
    const restaurant = await prisma.restaurant.findUnique({
      where: {
        account: offer.username,
        archivedAt: null,
        moderation: "approved",
        city: { archivedAt: null },
      },
      select: { id: true, cityId: true },
    });

    // An account nobody has added to the catalogue cannot be guessed at: the
    // offer would need an invented restaurant, category and zone. Reported by
    // name so the operator knows what to add, then re-runs the delivery.
    if (restaurant === null) {
      rejected += 1;
      unknownAccounts.add(offer.username);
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
      // The text changed after approval: back to the queue with a trail, so a
      // rewrite is never attributed to the earlier reviewer.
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
            // No user is signed in: the scraper is the actor, named so the
            // history does not pretend a person made this change.
            userId: "ingest",
            userEmail: "scraper@instagram",
            action: "edit",
            entity: "offer",
            entityId: existing.id,
            cityId: restaurant.cityId,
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

      conflicts += 1;
      continue;
    }

    // Not published, or approved with nothing a visitor could see changed: the
    // row is still the scraper's to describe, and the decision stands. Either
    // way it is a refresh of a row that already existed, never a new offer.
    await prisma.offer.update({
      where: { id: existing.id },
      data,
    });
    updated += 1;
  }

  return {
    accepted,
    updated,
    conflicts,
    rejected,
    unknownAccounts: [...unknownAccounts],
  };
}
