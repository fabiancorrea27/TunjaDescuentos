import { snapshot } from "@/lib/audit/snapshot";
import { prisma } from "@/lib/db";

export type ModerationDecision = "approved" | "rejected";

export type ModerationActor = {
  id: string;
  email: string;
};

export type PendingOffer = {
  id: string;
  title: string;
  description: string;
  conditions: string;
  // Shown to the moderator only: it is how they reply, and the form tells the
  // sender it is not published. Never add this to the public Offer type.
  contact: string | null;
  value: string;
  restaurantName: string;
  source: string;
  publishedAt: string;
  validFrom: string;
  validTo: string;
  confidence: number;
  needsReview: boolean;
};

function toDay(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export async function getPendingOffers(): Promise<PendingOffer[]> {
  const rows = await prisma.offer.findMany({
    where: { moderation: "pending" },
    include: { restaurant: { select: { name: true } } },
    orderBy: [{ publishedAt: "asc" }, { id: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    conditions: row.conditions,
    contact: row.contact,
    value: row.value,
    restaurantName: row.restaurant.name,
    source: row.source,
    publishedAt: toDay(row.publishedAt),
    validFrom: toDay(row.validFrom),
    validTo: toDay(row.validTo),
    confidence: row.confidence,
    needsReview: row.needsReview,
  }));
}

// Update and audit row go in one transaction: if the log cannot be written the
// decision is rolled back, so there is never a change without a trail.
export async function setOfferModeration(
  id: string,
  moderation: ModerationDecision,
  actor: ModerationActor,
): Promise<void> {
  const reviewedAt = new Date();

  await prisma.$transaction(async (tx) => {
    const before = await tx.offer.findUniqueOrThrow({
      where: { id },
      select: { moderation: true, reviewedBy: true, reviewedAt: true },
    });

    await tx.offer.update({
      where: { id },
      data: { moderation, reviewedBy: actor.email, reviewedAt },
    });

    await tx.auditLog.create({
      data: {
        id: crypto.randomUUID(),
        userId: actor.id,
        userEmail: actor.email,
        action: moderation === "approved" ? "approve" : "reject",
        entity: "offer",
        entityId: id,
        before: snapshot(before),
        after: snapshot({
          moderation,
          reviewedBy: actor.email,
          reviewedAt: reviewedAt.toISOString(),
        }),
      },
    });
  });
}
