-- CreateEnum
CREATE TYPE "OperatorRole" AS ENUM ('ADMIN', 'STAFF');

-- CreateEnum
CREATE TYPE "InquiryStatus" AS ENUM ('PENDING', 'FLIGHT_HELD', 'CONFIRMED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "OperatorUser" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "displayName" TEXT NOT NULL DEFAULT 'Thamel Operator',
    "passwordHash" TEXT NOT NULL,
    "role" "OperatorRole" NOT NULL DEFAULT 'STAFF',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OperatorUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Expedition" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "regionId" TEXT NOT NULL,
    "grade" TEXT NOT NULL,
    "maxAltitudeM" INTEGER NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "basePriceUsd" INTEGER NOT NULL,
    "basePriceJpy" INTEGER NOT NULL,
    "coordinates" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "skylineOrder" INTEGER NOT NULL DEFAULT 0,
    "heroImage" TEXT NOT NULL,
    "gallery" JSONB NOT NULL,
    "titleJa" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "subtitleJa" TEXT NOT NULL,
    "subtitleEn" TEXT NOT NULL,
    "tategakiJa" TEXT NOT NULL,
    "summaryJa" TEXT NOT NULL,
    "summaryEn" TEXT NOT NULL,
    "highlights" JSONB NOT NULL,
    "bestSeasonJa" TEXT NOT NULL,
    "bestSeasonEn" TEXT NOT NULL,
    "kigoJa" TEXT NOT NULL,
    "kigoEn" TEXT NOT NULL,
    "elevationProfile" JSONB NOT NULL,
    "itinerary" JSONB NOT NULL,
    "inclusions" JSONB NOT NULL,
    "exclusions" JSONB NOT NULL,
    "packingList" JSONB NOT NULL,
    "guide" JSONB NOT NULL,
    "departures2027" JSONB NOT NULL,
    "faqs" JSONB NOT NULL,
    "groupTiers" JSONB NOT NULL,
    "addOns" JSONB NOT NULL,
    "privateGuideSurchargeUsd" INTEGER NOT NULL DEFAULT 140,
    "privateGuideSurchargeJpy" INTEGER NOT NULL DEFAULT 21000,
    "isFeatured" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Expedition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingInquiry" (
    "id" TEXT NOT NULL,
    "referenceCode" TEXT NOT NULL,
    "expeditionId" TEXT NOT NULL,
    "expeditionSlug" TEXT NOT NULL,
    "departureId" TEXT NOT NULL DEFAULT '',
    "departureDate" TEXT NOT NULL,
    "groupSize" TEXT NOT NULL,
    "discountPercent" INTEGER NOT NULL DEFAULT 0,
    "selectedAddOns" JSONB NOT NULL,
    "currency" TEXT NOT NULL,
    "totalAmount" INTEGER NOT NULL,
    "guestName" TEXT NOT NULL,
    "guestEmail" TEXT NOT NULL,
    "guestPhone" TEXT NOT NULL DEFAULT '',
    "notes" TEXT,
    "status" "InquiryStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookingInquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrekkerReview" (
    "id" TEXT NOT NULL,
    "expeditionSlug" TEXT NOT NULL,
    "regionId" TEXT NOT NULL,
    "authorName" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "dateLabel" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "quote" TEXT NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrekkerReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NewsletterSubscriber" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'en',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NewsletterSubscriber_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OperatorUser_username_key" ON "OperatorUser"("username");

-- CreateIndex
CREATE UNIQUE INDEX "OperatorUser_email_key" ON "OperatorUser"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Expedition_slug_key" ON "Expedition"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "BookingInquiry_referenceCode_key" ON "BookingInquiry"("referenceCode");

-- CreateIndex
CREATE INDEX "BookingInquiry_status_idx" ON "BookingInquiry"("status");

-- CreateIndex
CREATE INDEX "BookingInquiry_expeditionSlug_idx" ON "BookingInquiry"("expeditionSlug");

-- CreateIndex
CREATE INDEX "TrekkerReview_status_regionId_idx" ON "TrekkerReview"("status", "regionId");

-- CreateIndex
CREATE INDEX "TrekkerReview_expeditionSlug_idx" ON "TrekkerReview"("expeditionSlug");

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterSubscriber_email_key" ON "NewsletterSubscriber"("email");

-- AddForeignKey
ALTER TABLE "BookingInquiry" ADD CONSTRAINT "BookingInquiry_expeditionId_fkey" FOREIGN KEY ("expeditionId") REFERENCES "Expedition"("id") ON DELETE CASCADE ON UPDATE CASCADE;
