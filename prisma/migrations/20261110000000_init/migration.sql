-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "OfferType" AS ENUM ('discount', 'two_for_one', 'combo', 'freebie');

-- CreateEnum
CREATE TYPE "OfferSource" AS ENUM ('instagram', 'form');

-- CreateEnum
CREATE TYPE "ModerationState" AS ENUM ('pending', 'approved', 'rejected');

-- CreateTable
CREATE TABLE "Restaurant" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "account" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "zone" TEXT,
    "followers" INTEGER,

    CONSTRAINT "Restaurant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Offer" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "conditions" TEXT NOT NULL,
    "type" "OfferType" NOT NULL,
    "value" TEXT NOT NULL,
    "validFrom" DATE NOT NULL,
    "validTo" DATE NOT NULL,
    "publishedAt" DATE NOT NULL,
    "shortcode" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "source" "OfferSource" NOT NULL,
    "moderation" "ModerationState" NOT NULL DEFAULT 'pending',
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "Offer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Restaurant_account_key" ON "Restaurant"("account");

-- CreateIndex
CREATE INDEX "Restaurant_category_idx" ON "Restaurant"("category");

-- CreateIndex
CREATE INDEX "Restaurant_zone_idx" ON "Restaurant"("zone");

-- CreateIndex
CREATE UNIQUE INDEX "Offer_shortcode_key" ON "Offer"("shortcode");

-- CreateIndex
CREATE INDEX "Offer_restaurantId_idx" ON "Offer"("restaurantId");

-- CreateIndex
CREATE INDEX "Offer_validTo_idx" ON "Offer"("validTo");

-- CreateIndex
CREATE INDEX "Offer_moderation_idx" ON "Offer"("moderation");

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
