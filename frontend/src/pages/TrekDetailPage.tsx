import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Calendar,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Footprints,
  Home,
  Maximize2,
  Mountain,
  PenLine,
  Shield,
  Star,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { useCurator } from '../context/CuratorContext';
import {
  fetchCategories,
  fetchExpeditionBySlug,
  fetchFaqs,
  fetchRegions,
  fetchTrekkerStories,
  resolveMediaUrl,
  submitBookingInquiry,
} from '../services/api';
import type {
  CatalogCategoryRecord,
  Expedition,
  ExpeditionAddonId,
  FaqItem,
  PricingTier,
  RegionMeta,
  TrekkerStory,
} from '../types/api';
import { ElevationChart } from '../components/ElevationChart';
import { PersonalGuidePanel } from '../components/PersonalGuidePanel';
import { BookingSidebar } from '../components/BookingSidebar';
import { EditableImageSlot } from '../components/EditableImageSlot';
import { PhotoPlaceholderFrame } from '../components/PhotoPlaceholderFrame';
import { ShareStoryModal } from '../components/ShareStoryModal';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { useDocumentHead } from '../utils/seo';

const JUMP_SECTIONS = [
  { id: 'overview', ja: '概要', en: 'Overview' },
  { id: 'trip-facts', ja: '基本情報', en: 'Trip Facts' },
  { id: 'highlights', ja: '見どころ', en: 'Highlights' },
  { id: 'itinerary', ja: '日別行程', en: 'Itinerary' },
  { id: 'elevation-route', ja: '標高・ルート', en: 'Elevation & Route' },
  { id: 'include-exclude', ja: '料金内訳', en: 'Include / Exclude' },
  { id: 'your-guide', ja: '専属ガイド', en: 'Your Guide' },
  { id: 'departures-cost', ja: '2027年出発日', en: '2027 Departures' },
  { id: 'packing-list', ja: '装備リスト', en: 'Packing List' },
  { id: 'reviews', ja: '体験談', en: 'Reviews' },
  { id: 'faqs', ja: 'よくある質問', en: 'FAQs' },
] as const;

type JumpSectionId = (typeof JUMP_SECTIONS)[number]['id'];

export const TrekDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { locale, currency, t, lt, formatPrice } = useLocale();
  const { setDraftStatus } = useCurator();

  const [expedition, setExpedition] = useState<Expedition | null>(null);
  const [regions, setRegions] = useState<RegionMeta[]>([]);
  const [categories, setCategories] = useState<CatalogCategoryRecord[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [allStories, setAllStories] = useState<TrekkerStory[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeSection, setActiveSection] = useState<JumpSectionId>('overview');
  const [expandedDays, setExpandedDays] = useState<number[]>([]);
  const [expandAllDays, setExpandAllDays] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  useDocumentHead(
    expedition
      ? `${lt(expedition.title)} | Himalaya Keshiki`
      : 'Expedition Dossier | Himalaya Keshiki',
    expedition ? lt(expedition.subtitle) : undefined,
    expedition
      ? {
          canonicalPath: `/trek/${expedition.slug}`,
          imageUrl: expedition.heroImage,
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'TouristTrip',
            name: lt(expedition.title),
            description: lt(expedition.subtitle),
            url: `https://himalayakeshiki.com/trek/${expedition.slug}`,
            offers: {
              '@type': 'Offer',
              priceCurrency: 'USD',
              price: expedition.pricingTiers[0]?.priceUsd ?? 1490,
            },
          },
        }
      : undefined,
  );

  // Booking Sidebar & Modal State
  const [groupTier, setGroupTier] = useState<PricingTier['groupSize']>('4');
  const [selectedDepartureId, setSelectedDepartureId] = useState<string>('');
  const [selectedAddOns, setSelectedAddOns] = useState<ExpeditionAddonId[]>([]);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestNotes, setGuestNotes] = useState('');
  const [bookingRef, setBookingRef] = useState<string | null>(null);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  const sidebarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    Promise.all([
      fetchExpeditionBySlug(slug ?? ''),
      fetchRegions(),
      fetchCategories(),
      fetchFaqs(),
      fetchTrekkerStories(),
    ]).then(([data, regionList, catList, faqList, storyList]) => {
      if (!active) return;
      setExpedition(data);
      setDraftStatus(data?.status === 'DRAFT' ? 'DRAFT' : null);
      setRegions(regionList);
      setCategories(catList);
      setFaqs(faqList);
      if (faqList.length > 0) setOpenFaqId(faqList[0].id);
      setAllStories(storyList);
      if (data && data.departures2027.length > 0) {
        setSelectedDepartureId(data.departures2027[0].id);
      }
      setActiveSlide(0);
      setActiveSection('overview');
      setExpandedDays([]);
      setExpandAllDays(false);
      setLoading(false);
    });
    return () => {
      active = false;
      setDraftStatus(null);
    };
  }, [slug, setDraftStatus]);

  // Scroll-spy for Sticky Horizontal Section Jump-Bar
  useEffect(() => {
    if (!expedition) return;
    const handleScroll = () => {
      const scrollMarker = window.scrollY + 210;
      let current: JumpSectionId = JUMP_SECTIONS[0].id;
      for (const sec of JUMP_SECTIONS) {
        const el = document.getElementById(sec.id);
        if (el && el.offsetTop <= scrollMarker) {
          current = sec.id;
        }
      }
      setActiveSection(current);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [expedition]);

  // Lightbox Keyboard Support
  useEffect(() => {
    if (lightboxIndex === null || !expedition) return;
    const total = expedition.galleryImages.length;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') setLightboxIndex((i) => (i === null ? 0 : (i + 1) % total));
      if (e.key === 'ArrowLeft')
        setLightboxIndex((i) => (i === null ? 0 : (i - 1 + total) % total));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, expedition]);

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#F8FAFC] text-base font-medium text-[#0F1B2E]">
        Loading Expedition Dossier...
      </div>
    );
  }

  if (!expedition) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-[#F8FAFC] px-4 text-center text-[#0F1B2E]">
        <div className="max-w-md rounded-lg border border-slate-200/90 bg-white p-8 shadow-[0_8px_30px_rgba(15,27,46,0.06)]">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D9381E]">
            404 · {locale === 'ja' ? '記録未登録' : 'Dossier Not Found'}
          </div>
          <h1
            className={`mt-2 text-3xl font-medium text-[#0F1B2E] ${
              locale === 'ja' ? 'font-mincho' : 'font-serif'
            }`}
          >
            {locale === 'ja' ? '遠征ドシエが見つかりません' : 'Expedition Dossier Not Found'}
          </h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">
            {locale === 'ja'
              ? '指定されたルートは準備中または移動された可能性があります。'
              : 'This route may not be published yet or the link may have changed.'}
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center justify-center rounded-md bg-[#0E1729] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#D9381E]"
          >
            {locale === 'ja' ? 'ベースキャンプへ戻る' : 'Return to Base Camp'}
          </Link>
        </div>
      </div>
    );
  }

  const regionMeta = regions.find((r) => r.id === expedition.region);
  const matchedCategory =
    categories.find((c) => c.slug === expedition.region) ??
    categories.find((c) => c.slug === expedition.category);
  const breadcrumbCategoryLabel = matchedCategory
    ? locale === 'ja'
      ? matchedCategory.nameJa
      : matchedCategory.nameEn
    : regionMeta
      ? lt(regionMeta.name)
      : expedition.navGroup || expedition.region;
  const slides =
    expedition.galleryImages.length > 0 ? expedition.galleryImages : [expedition.heroImage];

  const scrollToSection = (id: JumpSectionId) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const toggleAddOn = (id: ExpeditionAddonId) => {
    setSelectedAddOns((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleDay = (dayNum: number) => {
    setExpandedDays((prev) =>
      prev.includes(dayNum) ? prev.filter((d) => d !== dayNum) : [...prev, dayNum],
    );
  };

  const handleToggleExpandAll = () => {
    if (expandAllDays) {
      setExpandedDays([]);
      setExpandAllDays(false);
    } else {
      setExpandedDays(expedition.itinerary.map((d) => d.day));
      setExpandAllDays(true);
    }
  };

  const handleSelectDeparture = (depId: string) => {
    setSelectedDepartureId(depId);
    sidebarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Compute estimate for Reservation Modal summary
  const baseSolo =
    expedition.pricingTiers.find((t) => t.groupSize === '1') ?? expedition.pricingTiers[0];
  const discountPct =
    groupTier === '2' ? 8 : groupTier === '4' ? 15 : groupTier === '8+' ? 22 : 0;
  const discountedUsd = Math.round(baseSolo.priceUsd * (1 - discountPct / 100));
  const discountedJpy =
    Math.round((baseSolo.priceJpy * (1 - discountPct / 100)) / 1000) * 1000;
  const addOnUsd =
    (selectedAddOns.includes('japanese_guide') ? 140 : 0) +
    (selectedAddOns.includes('heritage_hotel') ? 120 : 0) +
    (selectedAddOns.includes('heli_return') ? 450 : 0);
  const addOnJpy =
    (selectedAddOns.includes('japanese_guide') ? 21000 : 0) +
    (selectedAddOns.includes('heritage_hotel') ? 18000 : 0) +
    (selectedAddOns.includes('heli_return') ? 68000 : 0);
  const perPersonUsd = discountedUsd + addOnUsd;
  const perPersonJpy = discountedJpy + addOnJpy;

  const selectedDeparture =
    expedition.departures2027.find((d) => d.id === selectedDepartureId) ??
    expedition.departures2027[0];

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingBooking(true);
    const res = await submitBookingInquiry({
      expeditionSlug: expedition.slug,
      departureId: selectedDepartureId,
      groupSize: groupTier,
      privateJapaneseGuide: selectedAddOns.includes('japanese_guide'),
      addOns: selectedAddOns,
      discountPct,
      currency,
      estimatedTotal: currency === 'JPY' ? perPersonJpy : perPersonUsd,
      guestName,
      guestEmail,
      guestNotes,
    });
    setBookingRef(res.referenceId);
    setSubmittingBooking(false);
  };

  const relatedStories = allStories.filter(
    (s) => s.region === expedition.region || s.expeditionSlug === expedition.slug,
  );

  const tripFactTiles = [
    {
      icon: Mountain,
      label: { ja: '最高到達標高', en: 'Max Altitude' },
      value: `${expedition.maxAltitudeM.toLocaleString()}m`,
    },
    {
      icon: Calendar,
      label: { ja: '行程日数', en: 'Duration' },
      value: `${expedition.durationDays} ${locale === 'ja' ? '日間' : 'Days'}`,
    },
    {
      icon: Activity,
      label: { ja: '難易度グレード', en: 'Difficulty' },
      value: `Grade ${expedition.grade}`,
    },
    {
      icon: Compass,
      label: { ja: '最適シーズン', en: 'Best Season' },
      value: lt(expedition.bestWindows),
    },
    {
      icon: Users,
      label: { ja: 'ガイド安全比率', en: 'Guide Ratio' },
      value: '1:4 NMA Sherpa',
    },
    {
      icon: Home,
      label: { ja: '宿泊形態', en: 'Accommodation' },
      value: locale === 'ja' ? '山小屋ツイン個室' : 'Curated Teahouses',
    },
    {
      icon: Utensils,
      label: { ja: '食事条件', en: 'Meals' },
      value: locale === 'ja' ? '全行程 朝昼夕3食' : 'All Trail Meals (B·L·D)',
    },
    {
      icon: Shield,
      label: { ja: '高山病対策', en: 'Safety Protocol' },
      value: locale === 'ja' ? '朝夕2回 SpO2測定' : '2x Daily SpO2 + PAC',
    },
  ];

  return (
    <div className="bg-[#F8FAFC] text-[#0F1B2E]">
      {/* Dossier Header & Compact Slide Presentation Viewer */}
      <section className="border-b border-slate-200/80 bg-[#F8FAFC] pt-6 pb-8">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-[13px] text-slate-500"
          >
            <Link to="/" className="hover:text-[#D9381E]">
              {locale === 'ja' ? 'ホーム' : 'Home'}
            </Link>
            <span>›</span>
            <span>{breadcrumbCategoryLabel}</span>
            <span>›</span>
            <span className="font-medium text-[#0F1B2E]">{lt(expedition.title)}</span>
          </nav>

          <div className="mt-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-[#0F1B2E] shadow-sm">
                  <Star className="h-3.5 w-3.5 fill-[#D9381E] text-[#D9381E]" />
                  <span className="tabular-nums">4.95</span>
                </span>
                <span className="rounded-md bg-[#F4EFE6] px-2.5 py-1 text-[13px] font-medium text-[#9A6B16]">
                  {lt(expedition.kigoBadge)}
                </span>
                <span className="text-[13px] text-slate-500">{expedition.gpsCoordinates}</span>
              </div>

              <h1
                className={`mt-3 leading-[1.1] text-[#0F1B2E] ${
                  locale === 'ja' ? 'font-mincho font-semibold' : 'font-serif font-medium'
                }`}
                style={{ fontSize: 'clamp(2.1rem, 4vw, 3.25rem)' }}
              >
                {lt(expedition.title)}
              </h1>
              <p className="mt-2 max-w-2xl text-base leading-[1.65] text-slate-600">
                {lt(expedition.subtitle)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setLightboxIndex(activeSlide)}
              className="inline-flex shrink-0 items-center gap-2 self-start rounded-md border border-slate-300 bg-white px-4 py-2.5 text-[13px] font-medium text-[#0F1B2E] shadow-sm transition-colors hover:bg-[#0E1729] hover:text-white lg:self-auto"
            >
              <Maximize2 className="h-4 w-4" />
              <span>
                {locale === 'ja' ? '全画面スライドショー' : 'Fullscreen Gallery'} ({slides.length})
              </span>
            </button>
          </div>

          {/* Compact Slide Presentation Viewer */}
          <div className="mt-6 rounded-lg border border-slate-200/90 bg-white p-2.5 shadow-[0_6px_24px_rgba(15,27,46,0.05)] sm:p-3">
            <EditableImageSlot
              label={`Expedition Gallery · ${lt(expedition.title)}`}
              targetType="expedition_gallery"
              targetId={expedition.slug}
              slotKind="gallery"
              currentUrl={expedition.heroImage}
              galleryUrls={slides}
              allowMultiple
              badgePosition="top-right"
              onUpdated={(res) => {
                setExpedition((prev) => {
                  if (!prev) return prev;
                  const nextGallery = Array.isArray(res.gallery)
                    ? (res.gallery as string[])
                    : prev.galleryImages;
                  const nextHero =
                    typeof res.heroImage === 'string' ? res.heroImage : prev.heroImage;
                  return {
                    ...prev,
                    galleryImages: nextGallery,
                    heroImage: nextHero,
                  };
                });
                setActiveSlide(0);
              }}
            >
            <div className="relative h-[280px] w-full overflow-hidden rounded-md bg-[#0E1729] sm:h-[400px] lg:h-[460px]">
              {isCustomPhotoUrl(slides[activeSlide]) ? (
                <>
                  {/* Ambient Blurred Backdrop matching the photo's own palette */}
                  <img
                    src={resolveMediaUrl(slides[activeSlide])}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-55 blur-2xl brightness-75"
                  />
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={slides[activeSlide]}
                      src={resolveMediaUrl(slides[activeSlide])}
                      alt={`${lt(expedition.title)} slide ${activeSlide + 1}`}
                      onError={handleImageError}
                      initial={{ opacity: 0.45, scale: 0.99 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0.45 }}
                      transition={{ duration: 0.32 }}
                      onClick={() => setLightboxIndex(activeSlide)}
                      className="relative z-10 h-full w-full cursor-pointer object-contain drop-shadow-[0_12px_36px_rgba(0,0,0,0.45)]"
                    />
                  </AnimatePresence>
                </>
              ) : (
                <PhotoPlaceholderFrame title={lt(expedition.title)} />
              )}

              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-24 bg-gradient-to-t from-[#0E1729]/75 via-[#0E1729]/20 to-transparent" />

              {/* Slide Prev / Next Controls */}
              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous slide"
                    onClick={() =>
                      setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)
                    }
                    className="absolute left-3 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/20 bg-[#0E1729]/70 p-2 text-white backdrop-blur-md transition-colors hover:bg-[#D9381E]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next slide"
                    onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
                    className="absolute right-3 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/20 bg-[#0E1729]/70 p-2 text-white backdrop-blur-md transition-colors hover:bg-[#D9381E]"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}

              {/* Bottom Slide Status & Fullscreen Trigger */}
              <div className="absolute inset-x-4 bottom-3 z-20 flex items-center justify-between">
                <span className="rounded-md bg-[#0E1729]/80 px-2.5 py-1 text-[13px] font-medium text-white backdrop-blur-md tabular-nums">
                  {String(activeSlide + 1).padStart(2, '0')} /{' '}
                  {String(slides.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(activeSlide)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0E1729]/80 px-3 py-1 text-[13px] font-medium text-white backdrop-blur-md transition-colors hover:bg-[#D9381E]"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>{locale === 'ja' ? '拡大表示' : 'Expand'}</span>
                </button>
              </div>
            </div>
            </EditableImageSlot>

            {/* Compact Thumbnail Strip */}
            {slides.length > 1 && (
              <div className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-0.5">
                {slides.map((img, idx) => {
                  const isActive = idx === activeSlide;
                  return (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      className={`relative h-14 w-24 shrink-0 overflow-hidden rounded-md transition-all ${
                        isActive
                          ? 'ring-2 ring-[#D9381E] ring-offset-1'
                          : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      {isCustomPhotoUrl(img) ? (
                        <img
                          src={resolveMediaUrl(img)}
                          alt={`${lt(expedition.title)} thumbnail ${idx + 1}`}
                          onError={handleImageError}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <PhotoPlaceholderFrame compact />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Sticky Horizontal Section Jump-Bar */}
      <div className="sticky top-[73px] z-30 border-b border-slate-200/85 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto py-1">
            {JUMP_SECTIONS.map((sec) => {
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className={`relative shrink-0 px-3 py-3 text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'text-[#D9381E]'
                      : 'text-slate-600 hover:text-[#0F1B2E]'
                  }`}
                >
                  <span>{locale === 'ja' ? sec.ja : sec.en}</span>
                  {isActive && (
                    <motion.span
                      layoutId="trek-jump-underline"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-[#D9381E]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Direct Editorial Stream + Sticky Booking Sidebar */}
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-4 py-10 sm:px-8 lg:grid-cols-12">
        {/* Left 8 Columns: All Core Trek Sections Directly in Flow */}
        <div className="space-y-10 lg:col-span-8">
          {/* 1. Overview & 8 Trip Facts Grid */}
          <section
            id="overview"
            className="scroll-mt-44 rounded-lg border border-slate-200/90 bg-white p-6 shadow-[0_4px_20px_rgba(15,27,46,0.04)] sm:p-8"
          >
            <div className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
              {locale === 'ja'
                ? expedition.categoryLabelJa ?? 'ルート概要'
                : expedition.categoryLabelEn ?? 'Expedition Overview'}
            </div>
            <h2
              className={`mt-1 text-2xl font-medium text-[#0F1B2E] sm:text-[28px] ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
            >
              {locale === 'ja' ? '遠征・ルート概要' : 'Overview & Route Briefing'}
            </h2>
            <p className="mt-4 text-base leading-[1.8] text-slate-700 sm:text-[17px]">
              {lt(expedition.overview)}
            </p>

            {/* Dynamic Editorial Sections (Cultural Deep-Dive, Weather & Seasons, Permits) */}
            {expedition.editorialSections && expedition.editorialSections.length > 0 && (
              <div className="mt-6 space-y-5 border-t border-slate-100 pt-6">
                {expedition.editorialSections
                  .filter((sec) => sec.heading.toLowerCase() !== 'overview')
                  .map((sec, idx) => {
                    const isPermits = /permit/i.test(sec.heading);
                    const isWeather = /best\s+time|weather|season/i.test(sec.heading);
                    const seasonalMatches = isWeather
                      ? Array.from(
                          sec.body.matchAll(
                            /(Spring|Autumn|Winter|Summer\s*\/\s*Monsoon|Summer|Monsoon)\s*(\([^)]+\))?\s*:\s*([^]*?)(?=(?:Spring|Autumn|Winter|Summer\s*\/\s*Monsoon|Summer|Monsoon)\s*(?:\([^)]+\))?\s*:|$)/gi,
                          ),
                        )
                      : [];

                    if (isPermits) {
                      return (
                        <div
                          key={idx}
                          className="rounded-lg border border-[#C69214]/35 bg-[#FDFBF5] p-5"
                        >
                          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#9A6B16]">
                            <Shield className="h-4 w-4 text-[#D9381E]" />
                            <span>{sec.heading}</span>
                          </div>
                          <p className="mt-2.5 text-base leading-[1.8] text-slate-700 sm:text-[17px]">
                            {sec.body}
                          </p>
                        </div>
                      );
                    }

                    if (isWeather && seasonalMatches.length >= 2) {
                      return (
                        <div key={idx} className="space-y-3">
                          <h3
                            className={`text-lg font-semibold text-[#0F1B2E] ${
                              locale === 'ja' ? 'font-mincho' : 'font-serif'
                            }`}
                          >
                            {sec.heading}
                          </h3>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {seasonalMatches.map((m, sIdx) => (
                              <div
                                key={sIdx}
                                className="rounded-md border border-slate-200/80 bg-[#F8FAFC] p-4"
                              >
                                <div className="text-sm font-semibold text-[#D9381E]">
                                  {m[1]} {m[2] ?? ''}
                                </div>
                                <p className="mt-1.5 text-[15px] leading-relaxed text-slate-700">
                                  {m[3].trim()}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={idx}>
                        <h3
                          className={`text-lg font-semibold text-[#0F1B2E] ${
                            locale === 'ja' ? 'font-mincho' : 'font-serif'
                          }`}
                        >
                          {sec.heading}
                        </h3>
                        <p className="mt-1.5 text-base leading-[1.8] text-slate-700 sm:text-[17px]">
                          {sec.body}
                        </p>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Trip Facts / Dynamic At a Glance Grid */}
            <div id="trip-facts" className="scroll-mt-44 mt-8 border-t border-slate-100 pt-7">
              <h3
                className={`mb-4 text-xl font-medium text-[#0F1B2E] ${
                  locale === 'ja' ? 'font-mincho' : 'font-serif'
                }`}
              >
                {expedition.atAGlance && expedition.atAGlance.length > 0
                  ? locale === 'ja'
                    ? '行程・ツアー概要 (At a Glance)'
                    : 'At a Glance'
                  : locale === 'ja'
                    ? '遠征基本データ'
                    : 'Trip Facts'}
              </h3>
              {expedition.atAGlance && expedition.atAGlance.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {expedition.atAGlance.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-md border border-slate-200/75 bg-[#F8FAFC] p-3.5"
                    >
                      <div className="text-[13px] font-semibold uppercase tracking-wider text-[#D9381E]">
                        {item.label}
                      </div>
                      <div className="mt-1 text-[15px] font-semibold text-[#0F1B2E]">
                        {item.value}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {tripFactTiles.map((fact, idx) => {
                    const Icon = fact.icon;
                    return (
                      <div
                        key={idx}
                        className="rounded-md border border-slate-200/75 bg-[#F8FAFC] p-3.5"
                      >
                        <Icon className="h-4 w-4 text-[#D9381E]" />
                        <div className="mt-2 text-sm text-slate-500">{fact.label[locale]}</div>
                        <div className="mt-0.5 text-[15px] font-semibold text-[#0F1B2E]">
                          {fact.value}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* 2. Trip Highlights */}
          <section
            id="highlights"
            className="scroll-mt-44 rounded-lg border border-slate-200/90 bg-white p-6 shadow-[0_4px_20px_rgba(15,27,46,0.04)] sm:p-8"
          >
            <div className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
              {locale === 'ja' ? '見どころ' : 'Signature Highlights'}
            </div>
            <h2
              className={`mt-1 text-2xl font-medium text-[#0F1B2E] sm:text-[28px] ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
            >
              {locale === 'ja' ? 'この遠征のハイライト' : 'Trip Highlights'}
            </h2>
            <ul className="mt-5 space-y-3.5 rounded-md border border-slate-200/75 bg-[#F8FAFC] p-5 sm:p-6">
              {expedition.highlights.map((hl, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[#D9381E]" />
                  <span className="text-base leading-relaxed text-[#0F1B2E] sm:text-[17px]">{lt(hl)}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 3. Full Day-by-Day Itinerary Accordion */}
          <section
            id="itinerary"
            className="scroll-mt-44 rounded-lg border border-slate-200/90 bg-white p-6 shadow-[0_4px_20px_rgba(15,27,46,0.04)] sm:p-8"
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
                  {locale === 'ja' ? '日別行程表' : 'Day-by-Day Trail Log'}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3">
                  <h2
                    className={`text-2xl font-medium text-[#0F1B2E] sm:text-[30px] ${
                      locale === 'ja' ? 'font-mincho' : 'font-serif'
                    }`}
                  >
                    {t('dossierItineraryTitle')}
                  </h2>
                  <span className="rounded-md border border-[#C69214]/35 bg-[#FDF8EC] px-2.5 py-0.5 text-xs font-semibold text-[#9A6B16] tabular-nums">
                    {expedition.itinerary.length}{' '}
                    {locale === 'ja' ? '日間' : 'days'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleToggleExpandAll}
                className="rounded-md border border-slate-200 bg-[#F8FAFC] px-4 py-2 text-sm font-medium text-[#0F1B2E] transition-colors hover:border-[#D9381E] hover:bg-[#D9381E] hover:text-white"
              >
                {expandAllDays
                  ? locale === 'ja'
                    ? 'すべて閉じる'
                    : 'Collapse All Days'
                  : locale === 'ja'
                    ? '全日程を展開'
                    : 'Expand All Days'}
              </button>
            </div>

            <div className="space-y-2.5">
              {expedition.itinerary.map((day) => {
                const isOpen = expandedDays.includes(day.day);
                return (
                  <div
                    key={day.day}
                    className={`overflow-hidden rounded-lg border transition-all ${
                      isOpen
                        ? 'border-[#D9381E]/35 bg-white shadow-[0_8px_24px_rgba(15,27,46,0.06)]'
                        : 'border-slate-200/85 bg-[#FAF9F6] hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleDay(day.day)}
                      className="grid w-full grid-cols-12 items-center gap-3 px-4 py-3.5 text-left transition-colors sm:px-5"
                    >
                      <div className="col-span-9 flex items-center gap-3.5 sm:col-span-8">
                        <span className="shrink-0 rounded-md border border-[#D9381E]/30 bg-[#FDF2F0] px-2.5 py-1 text-[13px] font-bold text-[#D9381E] tabular-nums">
                          {day.timeSlot
                            ? day.timeSlot
                            : locale === 'ja'
                              ? `${day.day}日目`
                              : `Day ${String(day.day).padStart(2, '0')}`}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-[15px] font-semibold text-[#0F1B2E] sm:text-base">
                            {lt(day.title)}
                          </div>
                          {lt(day.fromTo) && lt(day.fromTo) !== lt(day.title) && (
                            <div className="truncate text-[13px] text-slate-500">
                              {lt(day.fromTo)}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="col-span-3 flex items-center justify-end gap-4 sm:col-span-4">
                        <span className="hidden text-sm font-medium text-slate-600 tabular-nums sm:inline">
                          {day.sleepAltitudeM > 0
                            ? `${day.sleepAltitudeM.toLocaleString()}m`
                            : '—'}
                        </span>
                        <span className="hidden border-l border-slate-200 pl-4 text-sm text-slate-500 sm:inline">
                          {day.walkingHours || '—'}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[#D9381E]' : ''
                          }`}
                        />
                      </div>
                    </button>

                    {isOpen && (() => {
                      const rawOvernight = day.overnight ?? `${day.sleepAltitudeM.toLocaleString()}m`;
                      const sentenceBoundary = rawOvernight.search(
                        /\s+(?:Arrive|Transfer|Today|After|Early|Trek|Drive|Fly|Begin|Start|Wake|Explore|Enjoy|Cross|Descend|Ascend|Following|Spend|Your)\b/,
                      );
                      const shortOvernight =
                        sentenceBoundary > 0
                          ? rawOvernight.slice(0, sentenceBoundary).trim()
                          : rawOvernight.length > 48
                            ? rawOvernight.split('.')[0].slice(0, 48).trim()
                            : rawOvernight;
                      const rawSummary = lt(day.summary);
                      const cleanedSummary =
                        shortOvernight && rawSummary.startsWith(shortOvernight)
                          ? rawSummary.slice(shortOvernight.length).trim()
                          : rawSummary;
                      return (
                      <div className="border-t border-slate-200/80 bg-white px-5 py-5">
                        <div className="mb-5 grid grid-cols-2 gap-x-6 gap-y-4 border-b border-slate-100 pb-5 sm:grid-cols-3">
                          <div className="flex items-start gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D9381E]/20 bg-[#FDF2F0] text-[#D9381E]">
                              <Mountain className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-slate-500">
                                {locale === 'ja' ? '最高標高' : 'Max Altitude'}
                              </div>
                              <div className="text-sm font-semibold text-[#0F1B2E] tabular-nums">
                                {day.altitudeLabel ?? `${day.sleepAltitudeM.toLocaleString()}m`}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-start gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D9381E]/20 bg-[#FDF2F0] text-[#D9381E]">
                              <Clock className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-slate-500">
                                {locale === 'ja' ? '所要時間' : 'Duration'}
                              </div>
                              <div className="text-sm font-semibold text-[#0F1B2E]">
                                {day.walkingHours || '—'}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-start gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D9381E]/20 bg-[#FDF2F0] text-[#D9381E]">
                              <Utensils className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-slate-500">
                                {locale === 'ja' ? '食事' : 'Meals'}
                              </div>
                              <div className="text-sm font-semibold text-[#0F1B2E]">
                                {day.meals ?? 'B·L·D'}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-start gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D9381E]/20 bg-[#FDF2F0] text-[#D9381E]">
                              <Home className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-slate-500">
                                {locale === 'ja' ? '宿泊' : 'Accommodation'}
                              </div>
                              <div className="text-sm font-semibold text-[#0F1B2E]">
                                {shortOvernight}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-start gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D9381E]/20 bg-[#FDF2F0] text-[#D9381E]">
                              <Footprints className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-slate-500">
                                {locale === 'ja' ? '距離' : 'Distance'}
                              </div>
                              <div className="text-sm font-semibold text-[#0F1B2E] tabular-nums">
                                {day.distanceLabel ?? `${day.distanceKm} km`}
                              </div>
                            </div>
                          </div>
                        </div>

                        <p className="text-base leading-[1.85] text-slate-700 sm:text-[17px]">
                          {cleanedSummary}
                        </p>

                        {day.subItems && day.subItems.length > 0 && (
                          <ul className="mt-4 space-y-2.5 border-t border-slate-100 pt-4">
                            {day.subItems.map((sub, sIdx) => (
                              <li
                                key={sIdx}
                                className="flex items-start gap-2.5 text-[15px] leading-relaxed text-slate-700 sm:text-base"
                              >
                                <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D9381E]" />
                                <span>
                                  {sub.title !== 'Stop' && (
                                    <strong className="font-semibold text-[#0F1B2E]">
                                      {sub.title}:{' '}
                                    </strong>
                                  )}
                                  {sub.detail}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          </section>

          {/* 4. Interactive SVG Elevation & Acclimatization Profile */}
          <section
            id="elevation-route"
            className="scroll-mt-44 rounded-lg border border-slate-200/90 bg-white p-6 shadow-[0_4px_20px_rgba(15,27,46,0.04)] sm:p-8"
          >
            <div className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
              {locale === 'ja' ? '標高・高所順応プロファイル' : 'Elevation & Acclimatization'}
            </div>
            <h2
              className={`mt-1 text-2xl font-medium text-[#0F1B2E] sm:text-[28px] ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
            >
              {t('dossierElevationTitle')}
            </h2>
            <p className="mb-6 mt-1.5 text-[15px] text-slate-600">
              {t('dossierElevationHint')}
            </p>
            <ElevationChart points={expedition.elevationProfile} />
          </section>

          {/* 5. Cost Include & Exclude */}
          <section
            id="include-exclude"
            className="scroll-mt-44 rounded-lg border border-slate-200/90 bg-white p-6 shadow-[0_4px_20px_rgba(15,27,46,0.04)] sm:p-8"
          >
            <div className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
              {locale === 'ja' ? '料金に含まれるもの・含まれないもの' : 'Transparent Inclusions'}
            </div>
            <h2
              className={`mt-1 mb-5 text-2xl font-medium text-[#0F1B2E] sm:text-[28px] ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
            >
              {locale === 'ja' ? '料金内訳' : 'Cost Include & Exclude'}
            </h2>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-lg border border-slate-200/85 bg-[#F8FAFC] p-5">
                <h3
                  className={`text-xl font-medium text-[#0F1B2E] ${
                    locale === 'ja' ? 'font-mincho' : 'font-serif'
                  }`}
                >
                  {t('dossierIncludesTitle')}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {expedition.includes.map((inc, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-slate-700 sm:text-base">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        {inc.title && inc.detail ? (
                          <>
                            <strong className="font-semibold text-[#0F1B2E]">
                              {inc.title}:{' '}
                            </strong>
                            {inc.detail}
                          </>
                        ) : (
                          lt(inc)
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-rose-200/70 bg-[#FDF8F8] p-5">
                <h3
                  className={`text-xl font-medium text-[#0F1B2E] ${
                    locale === 'ja' ? 'font-mincho' : 'font-serif'
                  }`}
                >
                  {t('dossierExcludesTitle')}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {expedition.excludes.map((exc, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-slate-700 sm:text-base">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-[#D9381E]" />
                      <span>
                        {exc.title && exc.detail ? (
                          <>
                            <strong className="font-semibold text-[#0F1B2E]">
                              {exc.title}:{' '}
                            </strong>
                            {exc.detail}
                          </>
                        ) : (
                          lt(exc)
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* 6. Compact Meet Your Personal Guide Card */}
          <PersonalGuidePanel
            embedded
            guide={expedition.leadGuide}
            expeditionSlug={expedition.slug}
            expeditionTitle={lt(expedition.title)}
          />

          {/* 7. 2027 Departure Dates & Group Tiers */}
          <section
            id="departures-cost"
            className="scroll-mt-44 rounded-lg border border-slate-200/90 bg-white p-6 shadow-[0_4px_20px_rgba(15,27,46,0.04)] sm:p-8"
          >
            <div className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
              {locale === 'ja' ? '2027年 催行スケジュール＆グループ割引' : '2027 Fixed Departures & Group Tiers'}
            </div>
            <h2
              className={`mt-1 mb-5 text-2xl font-medium text-[#0F1B2E] sm:text-[28px] ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
            >
              {t('dossierDeparturesTitle')}
            </h2>

            {/* Group Tier Quick Summary */}
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {expedition.pricingTiers.map((tier) => {
                const isSelectedTier = groupTier === tier.groupSize;
                return (
                  <button
                    key={tier.groupSize}
                    type="button"
                    onClick={() => setGroupTier(tier.groupSize)}
                    className={`rounded-md border p-3.5 text-left transition-all ${
                      isSelectedTier
                        ? 'border-[#D9381E] bg-[#FDF2F0]/60'
                        : 'border-slate-200/85 bg-[#F8FAFC] hover:border-slate-300'
                    }`}
                  >
                    <div className="text-[13px] font-medium text-slate-600">{lt(tier.label)}</div>
                    <div className="mt-1 text-base font-semibold text-[#0F1B2E] tabular-nums">
                      {formatPrice(tier.priceUsd, tier.priceJpy)}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3">
              {expedition.departures2027.map((dep, idx) => {
                const isSelected = dep.id === selectedDepartureId;
                return (
                  <div
                    key={dep.id}
                    className={`flex flex-col justify-between gap-4 rounded-lg border p-4 transition-all sm:flex-row sm:items-center ${
                      isSelected
                        ? 'border-[#D9381E]/50 bg-[#FDF2F0]/50'
                        : 'border-slate-200/85 bg-[#F8FAFC] hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[13px] font-semibold tabular-nums ${
                          isSelected
                            ? 'bg-[#D9381E] text-white'
                            : 'bg-[#0E1729] text-white'
                        }`}
                      >
                        0{idx + 1}
                      </div>
                      <div>
                        <div className="text-[15px] font-semibold text-[#0F1B2E] tabular-nums">
                          {dep.startDate} — {dep.endDate}
                        </div>
                        <div className="mt-0.5 text-[13px] text-slate-600">
                          {lt(dep.seasonKigo)} · {dep.spotsLeft} {t('spotsLeft')}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span
                        className={`rounded-md px-2.5 py-1 text-[13px] font-medium ${
                          dep.status === 'guaranteed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : dep.status === 'filling'
                              ? 'bg-[#FDF2F0] text-[#D9381E]'
                              : 'bg-slate-200/70 text-slate-700'
                        }`}
                      >
                        {dep.status === 'guaranteed'
                          ? t('statusGuaranteed')
                          : dep.status === 'filling'
                            ? t('statusFilling')
                            : t('statusOpen')}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleSelectDeparture(dep.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                          isSelected
                            ? 'bg-[#D9381E] text-white'
                            : 'bg-[#0E1729] text-white hover:bg-[#D9381E]'
                        }`}
                      >
                        <CalendarCheck className="h-3.5 w-3.5" />
                        <span>
                          {isSelected
                            ? locale === 'ja'
                              ? '選択中'
                              : 'Selected'
                            : locale === 'ja'
                              ? '日程を選択'
                              : 'Select Date'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 8. Essential Packing List */}
          <section
            id="packing-list"
            className="scroll-mt-44 rounded-lg border border-slate-200/90 bg-white p-6 shadow-[0_4px_20px_rgba(15,27,46,0.04)] sm:p-8"
          >
            <div className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
              {locale === 'ja' ? '装備・レイヤリング指針' : 'Alpine Gear System'}
            </div>
            <h2
              className={`mt-1 mb-4 text-2xl font-medium text-[#0F1B2E] sm:text-[28px] ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
            >
              {t('dossierGearTitle')}
            </h2>
            {expedition.packingIntro && (
              <p className="mb-5 text-[15px] leading-relaxed text-slate-600">
                {expedition.packingIntro}
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {expedition.packingChecklist && expedition.packingChecklist.length > 0
                ? expedition.packingChecklist.map((grp, idx) => (
                    <div
                      key={idx}
                      className="rounded-md border border-slate-200/80 bg-[#F8FAFC] p-4"
                    >
                      <div className="border-b border-slate-200/80 pb-2 text-[13px] font-semibold text-[#D9381E]">
                        {grp.category}
                      </div>
                      <p className="mt-3 text-[14px] leading-relaxed text-slate-700">
                        {grp.detail ?? grp.items}
                      </p>
                    </div>
                  ))
                : expedition.gearChecklist.map((cat, idx) => (
                    <div
                      key={idx}
                      className="rounded-md border border-slate-200/80 bg-[#F8FAFC] p-4"
                    >
                      <div className="border-b border-slate-200/80 pb-2 text-[13px] font-semibold text-[#D9381E]">
                        {lt(cat.category)}
                      </div>
                      <ul className="mt-3 space-y-2 text-[14px] text-slate-700">
                        {cat.items.map((item, j) => (
                          <li key={j}>• {lt(item)}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
            </div>
          </section>

          {/* 9. Verified Trekker Reviews */}
          <section
            id="reviews"
            className="scroll-mt-44 rounded-lg border border-slate-200/90 bg-white p-6 shadow-[0_4px_20px_rgba(15,27,46,0.04)] sm:p-8"
          >
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
                  {locale === 'ja' ? '帰国者レビュー' : 'Verified Field Reports'}
                </div>
                <h2
                  className={`mt-1 text-2xl font-medium text-[#0F1B2E] sm:text-[28px] ${
                    locale === 'ja' ? 'font-mincho' : 'font-serif'
                  }`}
                >
                  {t('storiesTitle')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex items-center gap-2 rounded-md bg-[#D9381E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B91C1C]"
              >
                <PenLine className="h-3.5 w-3.5" />
                <span>
                  {locale === 'ja' ? '体験記を投稿する' : 'Share Your Expedition Story'}
                </span>
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {relatedStories.map((story) => (
                <div
                  key={story.id}
                  className="rounded-md border border-slate-200/80 bg-[#F8FAFC] p-5"
                >
                  <div className="flex items-center justify-between text-[13px] text-slate-500">
                    <span>{lt(story.season)}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#D9381E]">
                      <Star className="h-3.5 w-3.5 fill-[#D9381E]" />
                      {story.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-3 font-serif text-base leading-relaxed text-[#0F1B2E]">
                    &ldquo;{lt(story.quote)}&rdquo;
                  </p>
                  <div className="mt-3 text-[13px] font-semibold text-[#0F1B2E]">
                    {story.trekkerName}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 10. Trek FAQs */}
          <section
            id="faqs"
            className="scroll-mt-44 rounded-lg border border-slate-200/90 bg-white p-6 shadow-[0_4px_20px_rgba(15,27,46,0.04)] sm:p-8"
          >
            <div className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
              {locale === 'ja' ? '遠征に関するご質問' : 'Expedition Logistics'}
            </div>
            <h2
              className={`mt-1 mb-5 text-2xl font-medium text-[#0F1B2E] sm:text-[28px] ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
            >
              {t('faqTitle')}
            </h2>
            <div className="divide-y divide-slate-100 rounded-md border border-slate-200/80">
              {(expedition.faqs && expedition.faqs.length > 0 ? expedition.faqs : faqs).map(
                (faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="flex w-full items-center justify-between px-4 py-3.5 text-left text-[15px] font-medium text-[#0F1B2E] hover:bg-slate-50"
                    >
                      <span>{lt(faq.question)}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                          isOpen ? 'rotate-180 text-[#D9381E]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 bg-[#F8FAFC] px-4 py-3 text-[15px] leading-relaxed text-slate-600">
                        {lt(faq.answer)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right 4 Columns: Sticky Group Discount Booking Sidebar */}
        <aside id="booking-sidebar" ref={sidebarRef} className="lg:col-span-4">
          <BookingSidebar
            expedition={expedition}
            groupTier={groupTier}
            setGroupTier={setGroupTier}
            selectedDepartureId={selectedDepartureId}
            setSelectedDepartureId={setSelectedDepartureId}
            selectedAddOns={selectedAddOns}
            onToggleAddOn={toggleAddOn}
            onOpenReserveModal={() => {
              setBookingRef(null);
              setBookingModalOpen(true);
            }}
          />
        </aside>
      </div>

      {/* In-App Reservation Modal */}
      {bookingModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B111E]/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 text-[#0F1B2E] shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => setBookingModalOpen(false)}
              aria-label="Close reservation modal"
              className="absolute right-4 top-4 rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F1B2E]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
              Himalaya Keshiki · Reservation Dispatch
            </div>
            <h3
              className={`mt-2 text-2xl font-medium text-[#0F1B2E] ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
            >
              {lt(expedition.title)}
            </h3>

            {bookingRef ? (
              <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50/70 p-5">
                <div className="text-sm font-semibold text-emerald-700 tabular-nums">
                  Confirmed · Reference {bookingRef}
                </div>
                <p className="mt-2 text-[15px] text-slate-700">
                  {locale === 'ja'
                    ? '仮予約リクエストを受領しました。カトマンズの日本語デスクより24時間以内に詳細行程表をお送りします。'
                    : 'Your expedition inquiry has been logged. Our Thamel Sherpa desk will reply within 24 hours.'}
                </p>
                <button
                  type="button"
                  onClick={() => setBookingModalOpen(false)}
                  className="mt-5 w-full rounded-md bg-[#0E1729] py-2.5 text-sm font-semibold text-white hover:bg-[#D9381E]"
                >
                  {locale === 'ja' ? '閉じる' : 'Close'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="mt-5 space-y-4">
                <div className="rounded-md border border-slate-200 bg-[#F8FAFC] p-3.5 text-[13px]">
                  <div className="font-semibold text-[#0F1B2E] tabular-nums">
                    Departure: {selectedDeparture?.startDate} — {selectedDeparture?.endDate}
                  </div>
                  <div className="mt-1 text-slate-600 tabular-nums">
                    Group Tier: {groupTier} {discountPct > 0 ? `(Save ${discountPct}%)` : ''} ·{' '}
                    {formatPrice(perPersonUsd, perPersonJpy)} /person
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-slate-600">
                    {locale === 'ja' ? 'お名前' : 'Full Name'}
                  </label>
                  <input
                    required
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder={locale === 'ja' ? '山田 太郎' : 'Taro Yamada'}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#0F1B2E] focus:border-[#D9381E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-slate-600">
                    {locale === 'ja' ? 'メールアドレス' : 'Email Address'}
                  </label>
                  <input
                    required
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="taro@example.jp"
                    className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#0F1B2E] focus:border-[#D9381E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-slate-600">
                    {locale === 'ja' ? 'ご要望・ご質問 (任意)' : 'Notes (Optional)'}
                  </label>
                  <textarea
                    rows={2}
                    value={guestNotes}
                    onChange={(e) => setGuestNotes(e.target.value)}
                    placeholder={
                      locale === 'ja'
                        ? '食事制限、レンタル装備など'
                        : 'Dietary needs, gear rental, or flight preferences'
                    }
                    className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#0F1B2E] focus:border-[#D9381E] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingBooking}
                  className="w-full rounded-md bg-[#D9381E] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-60"
                >
                  {submittingBooking
                    ? 'Dispatching...'
                    : locale === 'ja'
                      ? '予約リクエストを送信'
                      : 'Submit Reservation Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      <ShareStoryModal
        open={shareOpen}
        defaultExpeditionSlug={expedition.slug}
        onClose={() => setShareOpen(false)}
        onSubmitted={(created) => setAllStories((prev) => [created, ...prev])}
      />

      {/* Matte Sumi (#111215) Fullscreen Gallery Lightbox */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-between bg-[#111215]/95 p-4 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex w-full max-w-6xl items-center justify-between">
            <div className="text-[13px] font-medium text-slate-300">
              {String(lightboxIndex + 1).padStart(2, '0')} /{' '}
              {String(slides.length).padStart(2, '0')} ·{' '}
              <span className="text-white">{lt(expedition.title)}</span>
            </div>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close lightbox"
              className="rounded-md border border-white/15 p-2 text-white hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative flex w-full max-w-5xl flex-1 items-center justify-center py-4">
            <button
              type="button"
              onClick={() =>
                setLightboxIndex((lightboxIndex - 1 + slides.length) % slides.length)
              }
              aria-label="Previous image"
              className="absolute left-0 z-10 rounded-full border border-white/15 bg-[#111215]/80 p-2.5 text-white hover:bg-white/15"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            {isCustomPhotoUrl(slides[lightboxIndex]) ? (
              <img
                src={resolveMediaUrl(slides[lightboxIndex])}
                alt={`${lt(expedition.title)} ${lightboxIndex + 1}`}
                onError={handleImageError}
                className="max-h-[68vh] w-auto rounded-lg object-contain ring-1 ring-white/15"
              />
            ) : (
              <div className="h-[52vh] w-[min(86vw,760px)] overflow-hidden rounded-lg ring-1 ring-white/15">
                <PhotoPlaceholderFrame title={lt(expedition.title)} />
              </div>
            )}

            <button
              type="button"
              onClick={() => setLightboxIndex((lightboxIndex + 1) % slides.length)}
              aria-label="Next image"
              className="absolute right-0 z-10 rounded-full border border-white/15 bg-[#111215]/80 p-2.5 text-white hover:bg-white/15"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
            {slides.map((thumb, idx) => (
              <button
                key={`${thumb}-${idx}`}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className={`h-14 w-20 shrink-0 overflow-hidden rounded-md ring-1 transition-opacity ${
                  idx === lightboxIndex
                    ? 'opacity-100 ring-white'
                    : 'opacity-45 ring-white/20 hover:opacity-85'
                }`}
              >
                {isCustomPhotoUrl(thumb) ? (
                  <img
                    src={resolveMediaUrl(thumb)}
                    alt={`${lt(expedition.title)} thumb ${idx + 1}`}
                    onError={handleImageError}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <PhotoPlaceholderFrame compact />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
