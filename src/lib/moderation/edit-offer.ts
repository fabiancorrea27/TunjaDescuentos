import { snapshot } from "@/lib/audit/snapshot";
import { prisma } from "@/lib/db";
import type { OfferEdit } from "@/lib/moderation/edit";
import type { ModerationActor } from "@/lib/moderation/queue";

export async function editOffer(
  id: string,
  edit: OfferEdit,
  actor: ModerationActor,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const row = await tx.offer.findUniqueOrThrow({
      where: { id },
      select: {
        title: true,
        description: true,
        conditions: true,
        value: true,
        validFrom: true,
        validTo: true,
        restaurant: { select: { cityId: true } },
      },
    });
    const { restaurant, ...before } = row;

    await tx.offer.update({
      where: { id },
      data: {
        title: edit.title,
        description: edit.description,
        conditions: edit.conditions,
        value: edit.value,
        validFrom: new Date(`${edit.validFrom}T00:00:00.000Z`),
        validTo: new Date(`${edit.validTo}T00:00:00.000Z`),
      },
    });

    await tx.auditLog.create({
      data: {
        id: crypto.randomUUID(),
        userId: actor.id,
        userEmail: actor.email,
        action: "edit",
        entity: "offer",
        entityId: id,
        cityId: restaurant.cityId,
        before: snapshot(before),
        after: snapshot({
          ...before,
          ...edit,
          validFrom: `${edit.validFrom}T00:00:00.000Z`,
          validTo: `${edit.validTo}T00:00:00.000Z`,
        }),
      },
    });
  });
}

// Withdraw and restore are the same write with the ends swapped, so they share
// the transaction instead of keeping two copies of it.
async function setPublished(
  id: string,
  published: boolean,
  actor: ModerationActor,
): Promise<void> {
  const next = published ? "approved" : "withdrawn";

  await prisma.$transaction(async (tx) => {
    const before = await tx.offer.findUniqueOrThrow({
      where: { id },
      select: {
        moderation: true,
        restaurant: { select: { cityId: true } },
      },
    });

    await tx.offer.update({
      where: { id },
      data: { moderation: next },
    });

    await tx.auditLog.create({
      data: {
        id: crypto.randomUUID(),
        userId: actor.id,
        userEmail: actor.email,
        action: published ? "restore" : "withdraw",
        entity: "offer",
        entityId: id,
        cityId: before.restaurant.cityId,
        before: snapshot({ moderation: before.moderation }),
        after: snapshot({ moderation: next }),
      },
    });
  });
}

export async function withdrawOffer(
  id: string,
  actor: ModerationActor,
): Promise<void> {
  await setPublished(id, false, actor);
}

export async function restoreOffer(
  id: string,
  actor: ModerationActor,
): Promise<void> {
  await setPublished(id, true, actor);
}
