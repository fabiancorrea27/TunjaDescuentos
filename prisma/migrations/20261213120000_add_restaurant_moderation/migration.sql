-- AlterTable
ALTER TABLE "Restaurant" ADD COLUMN "moderation" "ModerationState" NOT NULL DEFAULT 'approved';
ALTER TABLE "Restaurant" ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "Restaurant_moderation_idx" ON "Restaurant"("moderation");
