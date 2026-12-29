import { snapshot } from "@/lib/audit/snapshot";
import { prisma } from "@/lib/db";
import type { RestaurantDraft } from "@/lib/restaurants/draft";

export type RestaurantModerationActor = {
  id: string;
  email: string;
};

// Reject and restore differ only in the state written, so they share the
// transaction. The audit row rides along: a decision can never be silent.
async function setModeration(
  id: string,
  moderation: "rejected" | "pending",
  actor: RestaurantModerationActor,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const before = await tx.restaurant.findUniqueOrThrow({
      where: { id },
      select: { moderation: true, cityId: true },
    });

    await tx.restaurant.update({ where: { id }, data: { moderation } });

    await tx.auditLog.create({
      data: {
        id: crypto.randomUUID(),
        userId: actor.id,
        userEmail: actor.email,
        action: moderation === "rejected" ? "reject" : "restore",
        entity: "restaurant",
        entityId: id,
        cityId: before.cityId,
        before: snapshot({ moderation: before.moderation }),
        after: snapshot({ moderation }),
      },
    });
  });
}

export async function rejectRestaurantSubmission(
  id: string,
  actor: RestaurantModerationActor,
): Promise<void> {
  await setModeration(id, "rejected", actor);
}

export async function restoreRestaurantSubmission(
  id: string,
  actor: RestaurantModerationActor,
): Promise<void> {
  await setModeration(id, "pending", actor);
}

// Approving is the only write that also changes the row a moderator corrected:
// the id is the public URL and stays editable while the proposal is pending.
// Everything lands in one transaction, so the fields, the state and the trail
// cannot disagree.
export async function approveRestaurantSubmission(
  originalId: string,
  draft: RestaurantDraft,
  actor: RestaurantModerationActor,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const before = await tx.restaurant.findUniqueOrThrow({
      where: { id: originalId },
      select: {
        id: true,
        name: true,
        account: true,
        category: true,
        cityId: true,
        neighbourhood: true,
        zone: true,
        moderation: true,
      },
    });

    const account = draft.account === "" ? null : draft.account;

    await tx.restaurant.update({
      where: { id: originalId },
      data: {
        id: draft.id,
        name: draft.name,
        account,
        category: draft.category,
        cityId: draft.cityId,
        neighbourhood: draft.neighbourhood,
        zone: draft.zone,
        moderation: "approved",
      },
    });

    await tx.auditLog.create({
      data: {
        id: crypto.randomUUID(),
        userId: actor.id,
        userEmail: actor.email,
        action: "approve",
        entity: "restaurant",
        entityId: draft.id,
        cityId: draft.cityId,
        before: snapshot(before),
        after: snapshot({
          id: draft.id,
          name: draft.name,
          account,
          category: draft.category,
          cityId: draft.cityId,
          neighbourhood: draft.neighbourhood,
          zone: draft.zone,
          moderation: "approved",
        }),
      },
    });
  });
}
