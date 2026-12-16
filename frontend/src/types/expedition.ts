export type Locale = 'ja' | 'en';
export type Currency = 'JPY' | 'USD';

export interface LocalizedText {
  ja: string;
  en: string;
}

export type RegionId =
  | 'everest'
  | 'annapurna'
  | 'langtang'
  | 'manaslu'
  | 'upper-mustang'
  | 'dolpo'
  | 'kanchenjunga'
  | 'makalu-barun'
  | 'dhaulagiri';

export type DifficultyGrade = 'II' | 'IV' | 'IV+';

export interface ElevationPoint {
  day: number;
  label: LocalizedText;
  altitudeM: number;
  walkingHours?: string;
  isAcclimatization?: boolean;
  note?: LocalizedText;
}

export interface DayLog {
  day: number;
  timeSlot?: string;
  title: LocalizedText;
  fromTo: LocalizedText;
  walkingHours: string;
  distanceKm: number;
  distanceLabel?: string;
  altitudeLabel?: string;
  ascentM: number;
  descentM: number;
  sleepAltitudeM: number;
  meals?: string;
  overnight?: string;
  isAcclimatization?: boolean;
  summary: LocalizedText;
  subItems?: ItinerarySubItem[];
}

export interface SherpaGuide {
  id: string;
  name: string;
  kanjiOrTitle: string;
  nmaLicense: string;
  languages: LocalizedText;
  summitRecord: LocalizedText;
  experienceYears: number;
  bio: LocalizedText;
  portraitUrl: string;
}

export interface DepartureDate {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  seasonKigo: LocalizedText;
  spotsLeft: number;
  status: 'open' | 'filling' | 'guaranteed';
}

export interface PricingTier {
  groupSize: '1' | '2' | '4' | '8+';
  label: LocalizedText;
  priceUsd: number;
  priceJpy: number;
  discountPct?: number;
}

export interface GearCategory {
  category: LocalizedText;
  items: LocalizedText[];
}

export interface AtAGlanceItem {
  label: string;
  value: string;
}

export interface EditorialSection {
  heading: string;
  body: string;
}

export interface PackingChecklistGroup {
  category: string;
  items: string;
  detail?: string;
}

export interface ItinerarySubItem {
  title: string;
  detail: string;
}

export interface InclusionEntry {
  ja: string;
  en: string;
  title?: string;
  detail?: string;
}

export interface FaqItem {
  id: string;
  question: LocalizedText;
  answer: LocalizedText;
}

export interface Expedition {
  id: string;
  slug: string;
  region: RegionId;
  category?: string;
  navGroup?: string;
  categoryLabelEn?: string;
  categoryLabelJa?: string;
  status?: 'DRAFT' | 'PUBLISHED';
  isFeatured?: boolean;
  sortOrder?: number;
  title: LocalizedText;
  subtitle: LocalizedText;
  tategakiPoem: string;
  maxAltitudeM: number;
  durationDays: number;
  grade: DifficultyGrade;
  kigoBadge: LocalizedText;
  bestWindows: LocalizedText;
  gpsCoordinates: string;
  lat: number;
  lng: number;
  skylineOrder: number;
  heroImage: string;
  galleryImages: string[];
  overview: LocalizedText;
  atAGlance?: AtAGlanceItem[];
  highlights: LocalizedText[];
  editorialSections?: EditorialSection[];
  elevationProfile: ElevationPoint[];
  itinerary: DayLog[];
  gearChecklist: GearCategory[];
  packingIntro?: string;
  packingChecklist?: PackingChecklistGroup[];
  includes: InclusionEntry[];
  excludes: InclusionEntry[];
  faqs?: FaqItem[];
  leadGuide: SherpaGuide;
  departures2027: DepartureDate[];
  pricingTiers: PricingTier[];
  privateJapaneseGuideSurchargeUsd: number;
  privateJapaneseGuideSurchargeJpy: number;
}

export interface RegionMeta {
  id: RegionId;
  name: LocalizedText;
  kanji: string;
  altitudeRange: string;
  bestSeason: LocalizedText;
  description: LocalizedText;
  coordinates: string;
  imageUrl: string;
  featuredSlug: string;
}

export interface TrekkerStory {
  id: string;
  region: RegionId;
  expeditionSlug: string;
  expeditionTitle: LocalizedText;
  trekkerName: string;
  origin: LocalizedText;
  summitElevationM: number;
  season: LocalizedText;
  rating: number;
  quote: LocalizedText;
  photoUrl: string;
  approved?: boolean;
}

export interface JournalArticle {
  id: string;
  tag: LocalizedText;
  title: LocalizedText;
  excerpt: LocalizedText;
  readTime: string;
  imageUrl: string;
  targetPath: string;
}

export interface PhotoAlbumItem {
  id: string;
  title: LocalizedText;
  location: LocalizedText;
  altitudeM: number;
  caption?: LocalizedText;
  imageUrl: string;
}

export type ExpeditionAddonId = 'japanese_guide' | 'heritage_hotel' | 'heli_return';

export interface BookingInquiryPayload {
  expeditionSlug: string;
  departureId: string;
  groupSize: PricingTier['groupSize'];
  privateJapaneseGuide: boolean;
  addOns?: ExpeditionAddonId[];
  discountPct?: number;
  currency: Currency;
  estimatedTotal: number;
  guestName?: string;
  guestEmail?: string;
  guestNotes?: string;
}

export type BookingStatus = 'Pending' | 'Flight Held' | 'Confirmed';

export interface BookingRecord {
  id?: string;
  referenceId: string;
  createdAt: string;
  expeditionSlug: string;
  expeditionTitle: string;
  departureId: string;
  departureDate: string;
  groupSize: PricingTier['groupSize'];
  discountPct: number;
  addOns: ExpeditionAddonId[];
  currency: Currency;
  estimatedTotal: number;
  guestName: string;
  guestEmail: string;
  guestNotes?: string;
  status: BookingStatus;
}

export type StaffRole = 'ADMIN' | 'STAFF';

export interface StaffAccount {
  id: string;
  username: string;
  email: string;
  role: StaffRole;
  displayName: string;
  passwordHash: string;
}

export interface OperatorSession {
  token: string;
  accountId: string;
  username: string;
  email: string;
  displayName: string;
  role: StaffRole;
  issuedAt: string;
}
