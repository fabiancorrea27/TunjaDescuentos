-- AlterEnum
ALTER TYPE "AuditAction" ADD VALUE 'archive';
ALTER TYPE "AuditAction" ADD VALUE 'unarchive';

-- AlterTable
ALTER TABLE "Restaurant" ADD COLUMN "archivedAt" TIMESTAMP(3);
