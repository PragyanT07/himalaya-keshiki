import type { ParsedExpeditionDto } from './pdfExpeditionParser';
import { prisma } from './prisma';

export async function upsertExpeditionFromDto(dto: ParsedExpeditionDto) {
  const existing = await prisma.expedition.findUnique({ where: { slug: dto.slug } });
  const totalCount = existing ? existing.sortOrder : (await prisma.expedition.count()) + 1;

  const storedPackingChecklist = dto.packingIntro
    ? [{ category: '__INTRO__', items: dto.packingIntro }, ...dto.packingChecklist]
    : dto.packingChecklist;

  const data = {
    slug: dto.slug,
    regionId: dto.regionId,
    category: dto.category,
    navGroup: dto.navGroup,
    categoryLabelEn: dto.categoryLabelEn,
    categoryLabelJa: dto.categoryLabelJa,
    status: dto.status,
    grade: dto.grade,
    maxAltitudeM: dto.maxAltitudeM,
    durationDays: dto.durationDays,
    basePriceUsd: dto.basePriceUsd,
    basePriceJpy: dto.basePriceJpy,
    coordinates: dto.coordinates,
    lat: dto.lat,
    lng: dto.lng,
    heroImage: dto.heroImage,
    gallery: dto.gallery as object,
    titleEn: dto.titleEn,
    titleJa: dto.titleJa,
    subtitleEn: dto.subtitleEn,
    subtitleJa: dto.subtitleJa,
    tategakiJa: dto.tategakiJa,
    summaryEn: dto.summaryEn,
    summaryJa: dto.summaryJa,
    bestSeasonEn: dto.bestSeasonEn,
    bestSeasonJa: dto.bestSeasonJa,
    kigoEn: dto.kigoEn,
    kigoJa: dto.kigoJa,
    atAGlance: dto.atAGlance as object,
    highlights: dto.highlights as object,
    editorialSections: dto.editorialSections as object,
    elevationProfile: dto.elevationProfile as object,
    itinerary: dto.itinerary as object,
    inclusions: dto.inclusions as object,
    exclusions: dto.exclusions as object,
    packingList: dto.packingList as object,
    packingChecklist: storedPackingChecklist as object,
    guide: dto.guide as object,
    departures2027: dto.departures2027 as object,
    faqs: dto.faqs as object,
    groupTiers: dto.groupTiers as object,
    addOns: dto.addOns as object,
    sortOrder: totalCount,
  };

  return prisma.expedition.upsert({
    where: { slug: dto.slug },
    update: data,
    create: { ...data, skylineOrder: totalCount, isFeatured: true },
  });
}
