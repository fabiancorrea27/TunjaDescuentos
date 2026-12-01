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
    const before = await tx.offer.findUniqueOrThrow({
      where: { id },
      select: {
        title: true,
        description: true,
        conditions: true,
        value: true,
        validFrom: true,
        validTo: true,
      },
    });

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

export async function withdrawOffer(
  id: string,
  actor: ModerationActor,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const before = await tx.offer.findUniqueOrThrow({
      where: { id },
      select: { moderation: true },
    });

    await tx.offer.update({
      where: { id },
      data: { moderation: "withdrawn" },
    });

    await tx.auditLog.create({
      data: {
        id: crypto.randomUUID(),
        userId: actor.id,
        userEmail: actor.email,
        action: "withdraw",
        entity: "offer",
        entityId: id,
        before: snapshot(before),
        after: snapshot({ moderation: "withdrawn" }),
      },
    });
  });
}
