import type {
  AtAGlanceItem,
  BookingInquiryPayload,
  BookingRecord,
  BookingStatus,
  Currency,
  DifficultyGrade,
  EditorialSection,
  ElevationPoint,
  Expedition,
  ExpeditionAddonId,
  FaqItem,
  InclusionEntry,
  JournalArticle,
  Locale,
  OperatorSession,
  PackingChecklistGroup,
  PhotoAlbumItem,
  PricingTier,
  RegionId,
  RegionMeta,
  SherpaGuide,
  StaffAccount,
  StaffRole,
  TrekkerStory,
} from './expedition';

export type {
  AtAGlanceItem,
  BookingInquiryPayload,
  BookingRecord,
  BookingStatus,
  Currency,
  DifficultyGrade,
  EditorialSection,
  ElevationPoint,
  Expedition,
  ExpeditionAddonId,
  FaqItem,
  InclusionEntry,
  JournalArticle,
  Locale,
  OperatorSession,
  PackingChecklistGroup,
  PhotoAlbumItem,
  PricingTier,
  RegionId,
  RegionMeta,
  SherpaGuide,
  StaffAccount,
  StaffRole,
  TrekkerStory,
};

export type StaffSession = OperatorSession;

export interface ExpeditionQueryParams {
  regionId?: RegionId;
  grade?: Expedition['grade'];
  minAltitudeM?: number;
}

export interface TrekkerReviewPayload {
  expeditionSlug: string;
  authorName: string;
  origin: string;
  dateLabel: string;
  rating: number;
  quote: string;
  locale: Locale;
}

export interface NewsletterPayload {
  email: string;
  locale: Locale;
}

export interface NewsletterSubscriberRecord {
  id: string;
  email: string;
  locale: Locale;
  subscribedAt: string;
}

export interface ApiResponse<T> {
  data: T;
  ok: boolean;
  source: 'remote' | 'local';
}

export interface ParsedExpeditionDraft {
  slug: string;
  regionId: string;
  category: string;
  navGroup: string;
  categoryLabelEn: string;
  categoryLabelJa: string;
  status: 'DRAFT' | 'PUBLISHED';
  grade: string;
  maxAltitudeM: number;
  durationDays: number;
  basePriceUsd: number;
  basePriceJpy: number;
  coordinates: string;
  lat: number;
  lng: number;
  heroImage: string;
  gallery: string[];
  titleEn: string;
  titleJa: string;
  subtitleEn: string;
  subtitleJa: string;
  tategakiJa: string;
  summaryEn: string;
  summaryJa: string;
  bestSeasonEn: string;
  bestSeasonJa: string;
  kigoEn: string;
  kigoJa: string;
  atAGlance: AtAGlanceItem[];
  highlights: Array<{ ja: string; en: string }>;
  editorialSections: EditorialSection[];
  elevationProfile: ElevationPoint[];
  itinerary: Array<{
    day: number;
    timeSlot?: string;
    title: { ja: string; en: string };
    fromTo: { ja: string; en: string };
    walkingHours: string;
    distanceKm: number;
    ascentM: number;
    descentM: number;
    sleepAltitudeM: number;
    meals?: string;
    summary: { ja: string; en: string };
  }>;
  inclusions: InclusionEntry[];
  exclusions: InclusionEntry[];
  packingIntro?: string;
  packingList: Array<{ category: { ja: string; en: string }; items: Array<{ ja: string; en: string }> }>;
  packingChecklist: PackingChecklistGroup[];
  faqs: FaqItem[];
  guide: SherpaGuide;
  departures2027: Array<{
    id: string;
    startDate: string;
    endDate: string;
    seasonKigo: { ja: string; en: string };
    spotsLeft: number;
    status: 'open' | 'filling' | 'guaranteed';
  }>;
  groupTiers: PricingTier[];
  addOns: Array<{ id: string; priceUsd: number; priceJpy: number }>;
  sourceFilename?: string;
}

export interface PdfImportResponse {
  count: number;
  drafts: ParsedExpeditionDraft[];
  saved: Expedition[];
  errors: Array<{ filename: string; error: string }>;
}

export interface SiteSectionRecord {
  id: string;
  key: string;
  label: string;
  data: Record<string, unknown>;
  updatedAt: string;
}

export interface JournalPostRecord {
  id: string;
  slug: string;
  category: string;
  titleEn: string;
  titleJa: string;
  excerptEn: string;
  excerptJa: string;
  bodyEn: string;
  bodyJa: string;
  readTime: string;
  heroImage: string;
  relatedExpeditionSlug?: string | null;
  status: 'DRAFT' | 'PUBLISHED';
  sortOrder: number;
}

export interface HomeFaqRecord {
  id: string;
  questionEn: string;
  questionJa: string;
  answerEn: string;
  answerJa: string;
  sortOrder: number;
  status: 'DRAFT' | 'PUBLISHED';
}

export interface SiteSettingsRecord {
  defaultLocale: 'ja' | 'en';
  defaultCurrency: 'JPY' | 'USD';
}

export interface CatalogCategoryRecord {
  id: string;
  slug: string;
  groupType: 'trekking-massif' | 'activity-category';
  nameEn: string;
  nameJa: string;
  subtitleEn: string;
  subtitleJa: string;
  descriptionEn: string;
  heroImage: string;
  sortOrder: number;
  isActive: boolean;
}

export interface SiteContentResponse {
  sections: Record<string, Record<string, unknown>>;
  journalPosts: JournalPostRecord[];
  faqs: HomeFaqRecord[];
  settings?: SiteSettingsRecord;
}

export interface DevSession {
  token: string;
  devId: string;
  issuedAt: string;
}

export interface SiteContentDraft {
  targetType: 'SiteSection' | 'JournalPost' | 'HomeFaq';
  keyOrSlug: string;
  title: string;
  summary: string;
  rawText: string;
}

export interface ValidatedPdfResult {
  filename: string;
  valid: boolean;
  classification: 'EXPEDITION_DOSSIER' | 'SITE_PAGE_CONTENT' | 'UNRELATED_DOCUMENT';
  errorCode?: string;
  errorMessage?: string;
  warnings: string[];
  alreadyInDb?: boolean;
  expeditionDraft?: ParsedExpeditionDraft;
  siteContentDraft?: SiteContentDraft;
}

export interface DevBulkImportResponse {
  total: number;
  duplicateFilteredCount?: number;
  validCount: number;
  rejectedCount: number;
  results: ValidatedPdfResult[];
}

export interface EmailNotificationLogRecord {
  id: string;
  recipient: string;
  subject: string;
  type: string;
  status: 'SENT' | 'LOGGED' | 'FAILED';
  error?: string | null;
  bodyPreview: string;
  createdAt: string;
}
