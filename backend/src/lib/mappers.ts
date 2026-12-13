import type { BookingInquiry, Expedition, InquiryStatus, TrekkerReview } from '@prisma/client';

const STATUS_TO_FRONTEND: Record<InquiryStatus, 'Pending' | 'Flight Held' | 'Confirmed' | 'Cancelled'> = {
  PENDING: 'Pending',
  FLIGHT_HELD: 'Flight Held',
  CONFIRMED: 'Confirmed',
  CANCELLED: 'Cancelled',
};

export function mapExpeditionToDto(row: Expedition) {
  const rawPacking = Array.isArray(row.packingChecklist)
    ? (row.packingChecklist as Array<{ category?: string; items?: string; detail?: string }>)
    : [];
  const introRow = rawPacking.find((p) => p.category === '__INTRO__');
  const packingChecklist = rawPacking.filter((p) => p.category !== '__INTRO__');

  return {
    id: row.id,
    slug: row.slug,
    region: row.regionId,
    category: row.category,
    navGroup: row.navGroup,
    categoryLabelEn: row.categoryLabelEn,
    categoryLabelJa: row.categoryLabelJa,
    status: row.status,
    isFeatured: row.isFeatured,
    sortOrder: row.sortOrder,
    title: { ja: row.titleJa, en: row.titleEn },
    subtitle: { ja: row.subtitleJa, en: row.subtitleEn },
    tategakiPoem: row.tategakiJa,
    maxAltitudeM: row.maxAltitudeM,
    durationDays: row.durationDays,
    grade: row.grade,
    kigoBadge: { ja: row.kigoJa, en: row.kigoEn },
    bestWindows: { ja: row.bestSeasonJa, en: row.bestSeasonEn },
    gpsCoordinates: row.coordinates,
    lat: row.lat,
    lng: row.lng,
    skylineOrder: row.skylineOrder,
    heroImage: row.heroImage,
    galleryImages: row.gallery,
    overview: { ja: row.summaryJa, en: row.summaryEn },
    atAGlance: row.atAGlance,
    highlights: row.highlights,
    editorialSections: row.editorialSections,
    elevationProfile: row.elevationProfile,
    itinerary: row.itinerary,
    gearChecklist: row.packingList,
    ...(introRow?.items ? { packingIntro: introRow.items } : {}),
    packingChecklist,
    includes: row.inclusions,
    excludes: row.exclusions,
    leadGuide: row.guide,
    departures2027: row.departures2027,
    pricingTiers: row.groupTiers,
    addOns: row.addOns,
    faqs: row.faqs,
    privateJapaneseGuideSurchargeUsd: row.privateGuideSurchargeUsd,
    privateJapaneseGuideSurchargeJpy: row.privateGuideSurchargeJpy,
  };
}

export function mapInquiryToRecord(
  row: BookingInquiry & { expedition?: { titleEn: string } | null },
) {
  return {
    id: row.id,
    referenceId: row.referenceCode,
    createdAt: row.createdAt.toISOString(),
    expeditionSlug: row.expeditionSlug,
    expeditionTitle: row.expedition?.titleEn ?? row.expeditionSlug,
    departureId: row.departureId,
    departureDate: row.departureDate,
    groupSize: row.groupSize,
    discountPct: row.discountPercent,
    addOns: row.selectedAddOns,
    currency: row.currency,
    estimatedTotal: row.totalAmount,
    guestName: row.guestName,
    guestEmail: row.guestEmail,
    guestPhone: row.guestPhone,
    guestNotes: row.notes ?? undefined,
    status: STATUS_TO_FRONTEND[row.status],
  };
}

export function mapReviewToStory(
  row: TrekkerReview,
  expeditionLookup?: Map<string, Expedition>,
) {
  const exp = expeditionLookup?.get(row.expeditionSlug);
  return {
    id: row.id,
    region: row.regionId,
    expeditionSlug: row.expeditionSlug,
    expeditionTitle: exp
      ? { ja: exp.titleJa, en: exp.titleEn }
      : { ja: row.expeditionSlug, en: row.expeditionSlug },
    trekkerName: row.authorName,
    origin: { ja: row.origin, en: row.origin },
    summitElevationM: exp?.maxAltitudeM ?? 5545,
    season: { ja: row.dateLabel, en: row.dateLabel },
    rating: row.rating,
    quote: { ja: row.quote, en: row.quote },
    photoUrl:
      exp?.heroImage ??
      'https://images.unsplash.com/photo-1516302752625-fcc3c50ae61f?auto=format&fit=crop&w=1200&q=85',
    approved: row.status === 'APPROVED',
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}
