import { prisma } from "@/lib/db";

export type AuditAction =
  | "approve"
  | "reject"
  | "edit"
  | "withdraw"
  | "restore"
  | "create"
  | "archive"
  | "unarchive";
export type AuditEntity = "offer" | "restaurant";

export type AuditSnapshot = Record<string, unknown>;

export type AuditEntry = {
  id: string;
  userEmail: string;
  action: AuditAction;
  entity: AuditEntity;
  entityId: string;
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
      createdAt: true,
      before: true,
      after: true,
    },
  });
}

export async function recentAudit(limit = 100): Promise<AuditEntry[]> {
  return prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      userEmail: true,
      action: true,
      entity: true,
      entityId: true,
      createdAt: true,
      before: true,
      after: true,
    },
  });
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
