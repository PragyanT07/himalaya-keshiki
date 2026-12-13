-- CreateTable
CREATE TABLE "SiteSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "defaultLocale" TEXT NOT NULL DEFAULT 'ja',
    "defaultCurrency" TEXT NOT NULL DEFAULT 'JPY',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSettings_pkey" PRIMARY KEY ("id")
);
