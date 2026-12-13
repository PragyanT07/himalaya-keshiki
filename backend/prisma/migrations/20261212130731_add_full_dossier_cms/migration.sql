-- AlterTable
ALTER TABLE "Expedition" ADD COLUMN     "atAGlance" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'trekking',
ADD COLUMN     "categoryLabelEn" TEXT NOT NULL DEFAULT 'Himalayan Expedition',
ADD COLUMN     "categoryLabelJa" TEXT NOT NULL DEFAULT 'ヒマラヤ遠征・トレッキング',
ADD COLUMN     "editorialSections" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "navGroup" TEXT NOT NULL DEFAULT 'Trekking in Nepal',
ADD COLUMN     "packingChecklist" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'PUBLISHED';
