import { prisma } from "@/lib/db";

export type AuditAction =
  | "approve"
  | "reject"
  | "edit"
  | "withdraw"
  | "restore";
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
