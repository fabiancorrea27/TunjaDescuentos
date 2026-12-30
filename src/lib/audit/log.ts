import { prisma } from "@/lib/db";
import { pageWindow } from "@/lib/pagination";

export type AuditAction =
  | "approve"
  | "reject"
  | "edit"
  | "withdraw"
  | "restore"
  | "create"
  | "archive"
  | "unarchive";
export type AuditEntity =
  | "offer"
  | "restaurant"
  | "city"
  | "zone"
  | "neighbourhood";

export type AuditSnapshot = Record<string, unknown>;

export type AuditEntry = {
  id: string;
  userEmail: string;
  action: AuditAction;
  entity: AuditEntity;
  entityId: string;
  cityId: string | null;
  createdAt: Date;
  before: unknown;
  after: unknown;
};

export async function auditTrail(
  entity: AuditEntity,
  entityId: string,
): Promise<AuditEntry[]> {
  return prisma.auditLog.findMany({
    where: { entity, entityId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      userEmail: true,
      action: true,
      entity: true,
      entityId: true,
      cityId: true,
      createdAt: true,
      before: true,
      after: true,
    },
  });
}

export type AuditHistory = {
  entries: AuditEntry[];
  total: number;
  page: number;
  totalPages: number;
};

export async function auditHistory(
  requestedPage: number,
  pageSize: number,
  cityId?: string,
): Promise<AuditHistory> {
  const where = cityId === undefined ? {} : { cityId };
  const total = await prisma.auditLog.count({ where });
  const window = pageWindow(requestedPage, total, pageSize);

  const entries = await prisma.auditLog.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: window.offset,
    take: window.limit,
    select: {
      id: true,
      userEmail: true,
      action: true,
      entity: true,
      entityId: true,
      cityId: true,
      createdAt: true,
      before: true,
      after: true,
    },
  });

  return { entries, total, page: window.page, totalPages: window.totalPages };
}

// The log stores the offer's id, but a moderator recognises the offer by its
// title. One query for the whole page, not one per row.
export async function offerTitles(ids: readonly string[]): Promise<Map<string, string>> {
  if (ids.length === 0) {
    return new Map();
  }

  const rows = await prisma.offer.findMany({
    where: { id: { in: [...ids] } },
    select: { id: true, title: true },
  });

  return new Map(rows.map((row) => [row.id, row.title]));
}

// Same idea as offerTitles: the entry stores the restaurant id, but a moderator
// reads the name. Archived ones are included on purpose, since archiving is
// exactly the change the history is here to report.
export async function restaurantNames(
  ids: readonly string[],
): Promise<Map<string, string>> {
  if (ids.length === 0) {
    return new Map();
  }

  const rows = await prisma.restaurant.findMany({
    where: { id: { in: [...ids] } },
    select: { id: true, name: true },
  });

  return new Map(rows.map((row) => [row.id, row.name]));
}

// Location entities use their own ids (city slug, "tunja-centro", ...); prefix
// the map key with the entity so a zone and neighbourhood could never collide.
export async function locationNames(
  entries: readonly { entity: AuditEntity; entityId: string }[],
): Promise<Map<string, string>> {
  const cityIds = entries
    .filter((entry) => entry.entity === "city")
    .map((entry) => entry.entityId);
  const zoneIds = entries
    .filter((entry) => entry.entity === "zone")
    .map((entry) => entry.entityId);
  const neighbourhoodIds = entries
    .filter((entry) => entry.entity === "neighbourhood")
    .map((entry) => entry.entityId);

  const [cities, zones, neighbourhoods] = await Promise.all([
    cityIds.length === 0
      ? Promise.resolve([])
      : prisma.city.findMany({
          where: { id: { in: [...new Set(cityIds)] } },
          select: { id: true, name: true },
        }),
    zoneIds.length === 0
      ? Promise.resolve([])
      : prisma.zone.findMany({
          where: { id: { in: [...new Set(zoneIds)] } },
          select: { id: true, label: true },
        }),
    neighbourhoodIds.length === 0
      ? Promise.resolve([])
      : prisma.neighbourhood.findMany({
          where: { id: { in: [...new Set(neighbourhoodIds)] } },
          select: { id: true, label: true },
        }),
  ]);

  const names = new Map<string, string>();
  for (const city of cities) names.set(`city:${city.id}`, city.name);
  for (const zone of zones) names.set(`zone:${zone.id}`, zone.label);
  for (const neighbourhood of neighbourhoods) {
    names.set(`neighbourhood:${neighbourhood.id}`, neighbourhood.label);
  }
  return names;
}
