import { snapshot } from "@/lib/audit/snapshot";
import { prisma } from "@/lib/db";
import type { ModerationState } from "@/lib/offers/vocabulary";
import {
  groupAccountsByCity,
  type AccountGroup,
} from "@/lib/restaurants/accounts";
import type { RestaurantDraft, RestaurantEdit } from "@/lib/restaurants/draft";
import { nextRestaurantSlug } from "@/lib/restaurants/slug";
import type { RestaurantSubmission } from "@/lib/restaurants/submission";

export type CatalogRestaurant = {
  id: string;
  name: string;
  account: string | null;
  category: string;
  cityId: string;
  cityName: string;
  cityDepartment: string;
  neighbourhood: string | null;
  neighbourhoodLabel: string | null;
  zone: string | null;
  zoneLabel: string | null;
  activeOffers: number;
  archived: boolean;
  moderation: ModerationState;
  createdAt: Date;
};

export type CreateRestaurantActor = {
  id: string;
  email: string;
};

export async function getCatalogRestaurants(): Promise<CatalogRestaurant[]> {
  const [rows, zones, neighbourhoods] = await Promise.all([
    prisma.restaurant.findMany({
      include: { city: { select: { name: true, department: true } } },
      orderBy: [{ name: "asc" }],
    }),
    prisma.zone.findMany({ select: { cityId: true, slug: true, label: true } }),
    prisma.neighbourhood.findMany({
      select: { cityId: true, slug: true, label: true },
    }),
  ]);

  const zoneLabels = new Map(
    zones.map((zone) => [`${zone.cityId}:${zone.slug}`, zone.label]),
  );
  const neighbourhoodLabels = new Map(
    neighbourhoods.map((neighbourhood) => [
      `${neighbourhood.cityId}:${neighbourhood.slug}`,
      neighbourhood.label,
    ]),
  );

  const activeCounts = await prisma.offer.groupBy({
    by: ["restaurantId"],
    where: { moderation: "approved" },
    _count: { _all: true },
  });
  const activeByRestaurant = new Map(
    activeCounts.map((row) => [row.restaurantId, row._count._all]),
  );

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    account: row.account,
    category: row.category,
    cityId: row.cityId,
    cityName: row.city.name,
    cityDepartment: row.city.department,
    neighbourhood: row.neighbourhood,
    neighbourhoodLabel:
      row.neighbourhood === null
        ? null
        : (neighbourhoodLabels.get(`${row.cityId}:${row.neighbourhood}`) ??
          row.neighbourhood),
    zone: row.zone,
    zoneLabel:
      row.zone === null
        ? null
        : (zoneLabels.get(`${row.cityId}:${row.zone}`) ?? row.zone),
    activeOffers: activeByRestaurant.get(row.id) ?? 0,
    archived: row.archivedAt !== null,
    moderation: row.moderation,
    createdAt: row.createdAt,
  }));
}

// The scraper walks the same accounts a visitor can see: approved, not archived
// and with a handle. A proposal or an archived row would scrape content the
// public catalogue does not show.
export async function getScraperAccounts(): Promise<AccountGroup[]> {
  const rows = await prisma.restaurant.findMany({
    where: {
      account: { not: null },
      moderation: "approved",
      archivedAt: null,
    },
    select: { account: true, cityId: true },
  });

  return groupAccountsByCity(rows);
}

// The audit row shares the transaction with the restaurant: if the log cannot be
// written, the creation rolls back, so a restaurant can never appear without a
// trail.
export async function createRestaurant(
  draft: RestaurantDraft,
  actor: CreateRestaurantActor,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.restaurant.create({
      data: {
        id: draft.id,
        name: draft.name,
        account: draft.account === "" ? null : draft.account,
        category: draft.category,
        cityId: draft.cityId,
        neighbourhood: draft.neighbourhood,
        zone: draft.zone,
      },
    });

    await tx.auditLog.create({
      data: {
        id: crypto.randomUUID(),
        userId: actor.id,
        userEmail: actor.email,
        action: "create",
        entity: "restaurant",
        entityId: draft.id,
        cityId: draft.cityId,
        before: snapshot({}),
        after: snapshot({
          name: draft.name,
          account: draft.account,
          category: draft.category,
          cityId: draft.cityId,
          neighbourhood: draft.neighbourhood,
          zone: draft.zone,
        }),
      },
    });
  });
}

// Same shape as editOffer: read the fields the trail reports, write, log, all in
// one transaction, so a restaurant can never change without a record of it.
export async function editRestaurant(
  id: string,
  edit: RestaurantEdit,
  actor: CreateRestaurantActor,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const before = await tx.restaurant.findUniqueOrThrow({
      where: { id },
      select: {
        name: true,
        account: true,
        category: true,
        cityId: true,
        neighbourhood: true,
        zone: true,
      },
    });

    await tx.restaurant.update({
      where: { id },
      data: {
        name: edit.name,
        account: edit.account === "" ? null : edit.account,
        category: edit.category,
        cityId: edit.cityId,
        neighbourhood: edit.neighbourhood,
        zone: edit.zone,
      },
    });

    await tx.auditLog.create({
      data: {
        id: crypto.randomUUID(),
        userId: actor.id,
        userEmail: actor.email,
        action: "edit",
        entity: "restaurant",
        entityId: id,
        cityId: edit.cityId,
        before: snapshot(before),
        after: snapshot({
          name: edit.name,
          account: edit.account,
          category: edit.category,
          cityId: edit.cityId,
          neighbourhood: edit.neighbourhood,
          zone: edit.zone,
        }),
      },
    });
  });
}

// Archive and unarchive differ only in the value written, so they share the
// transaction. Archiving hides the restaurant and its offers from every public
// view; unarchiving puts them back exactly as they were.
async function setArchived(
  id: string,
  archived: boolean,
  actor: CreateRestaurantActor,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const before = await tx.restaurant.findUniqueOrThrow({
      where: { id },
      select: { archivedAt: true, cityId: true },
    });

    const archivedAt = archived ? new Date() : null;

    await tx.restaurant.update({ where: { id }, data: { archivedAt } });

    await tx.auditLog.create({
      data: {
        id: crypto.randomUUID(),
        userId: actor.id,
        userEmail: actor.email,
        action: archived ? "archive" : "unarchive",
        entity: "restaurant",
        entityId: id,
        cityId: before.cityId,
        before: snapshot({ archivedAt: before.archivedAt }),
        after: snapshot({ archivedAt }),
      },
    });
  });
}

export async function archiveRestaurant(
  id: string,
  actor: CreateRestaurantActor,
): Promise<void> {
  await setArchived(id, true, actor);
}

export async function unarchiveRestaurant(
  id: string,
  actor: CreateRestaurantActor,
): Promise<void> {
  await setArchived(id, false, actor);
}

// A visitor cannot choose the id or the state: the slug is derived from the name
// and the row starts pending, so nothing it writes is public until a moderator
// approves it. No user is signed in, so the trail names the form as the actor,
// the same way the ingest names the scraper.
export async function createRestaurantSubmission(
  draft: RestaurantSubmission,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const id = await nextRestaurantSlug(
      draft.name,
      async (slug) =>
        (await tx.restaurant.findUnique({
          where: { id: slug },
          select: { id: true },
        })) !== null,
    );

    const account = draft.account === "" ? null : draft.account;

    await tx.restaurant.create({
      data: {
        id,
        name: draft.name,
        account,
        category: draft.category,
        cityId: draft.cityId,
        neighbourhood: draft.neighbourhood,
        zone: draft.zone,
        moderation: "pending",
        consentedAt: new Date(),
      },
    });

    await tx.auditLog.create({
      data: {
        id: crypto.randomUUID(),
        userId: "public",
        userEmail: "visitante@web",
        action: "create",
        entity: "restaurant",
        entityId: id,
        cityId: draft.cityId,
        before: snapshot({}),
        after: snapshot({
          id,
          name: draft.name,
          account,
          category: draft.category,
          cityId: draft.cityId,
          neighbourhood: draft.neighbourhood,
          zone: draft.zone,
          moderation: "pending",
        }),
      },
    });
  });
}
