import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { COMPANY_PAGES } from '../data/companyPagesData';
import { useLocale } from '../context/LocaleContext';
import { fetchCategories, fetchExpeditions, fetchRegions, resolveMediaUrl } from '../services/api';
import type { CatalogCategoryRecord, Expedition, RegionMeta } from '../types/api';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { fromPrice } from '../utils/pricing';
import { isTourExpedition, resolveEffectiveRegion } from '../utils/region';
import { PhotoPlaceholderFrame } from './PhotoPlaceholderFrame';

type DropdownKey = 'trekking' | 'tour' | 'activities' | 'company' | null;

const ATLAS_REGION_GROUPS: { id: string; labelJa: string; labelEn: string }[] = [
  { id: 'everest', labelJa: 'エベレスト / クンブ山群', labelEn: 'Everest / Khumbu' },
  { id: 'annapurna', labelJa: 'アンナプルナ山群', labelEn: 'Annapurna Trek' },
  { id: 'langtang', labelJa: 'ランタン谷', labelEn: 'Langtang Valley' },
  { id: 'manaslu', labelJa: 'マナスル & ムスタン', labelEn: 'Manaslu & Mustang' },
];

export const Navbar: React.FC = () => {
  const { locale, currency, toggleLocale, toggleCurrency, t, lt, formatPrice } = useLocale();
  const [openMenu, setOpenMenu] = useState<DropdownKey>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expeditions, setExpeditions] = useState<Expedition[]>([]);
  const [regions, setRegions] = useState<RegionMeta[]>([]);
  const [categories, setCategories] = useState<CatalogCategoryRecord[]>([]);
  const [activeRegion, setActiveRegion] = useState<string>('all');
  const [megaQuery, setMegaQuery] = useState<string>('');
  const [megaGrade, setMegaGrade] = useState<'all' | 'II' | 'IV' | 'IV+'>('all');
  const [megaAlt, setMegaAlt] = useState<'all' | '5000+' | '<5000'>('all');
  const [previewTrek, setPreviewTrek] = useState<Expedition | null>(null);
  const [previewTour, setPreviewTour] = useState<Expedition | null>(null);
  const [previewActivity, setPreviewActivity] = useState<Expedition | null>(null);
  const [mobileExpandedRegion, setMobileExpandedRegion] = useState<string | null>('everest');

  const navRef = useRef<HTMLDivElement>(null);
  const searchDrawerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return expeditions.slice(0, 6);
    return expeditions.filter((exp) => {
      const haystack = `${exp.title.en} ${exp.title.ja} ${exp.subtitle.en} ${exp.subtitle.ja} ${exp.region} ${exp.navGroup} ${exp.maxAltitudeM}m ${exp.maxAltitudeM}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [expeditions, searchQuery]);

  useEffect(() => {
    if (searchOpen) {
      const id = window.setTimeout(() => searchInputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
  }, [searchOpen]);

  useEffect(() => {
    fetchExpeditions().then((list) => {
      setExpeditions(list);
      setPreviewTrek((prev) => (prev ? list.find((e) => e.id === prev.id) ?? list[0] ?? null : list[0] ?? null));
    });
    fetchRegions().then(setRegions);
    fetchCategories().then((cats) => {
      setCategories(cats);
      const firstMassif = cats.find((c) => c.groupType === 'trekking-massif');
      if (firstMassif) {
        setMobileExpandedRegion((prev) => prev ?? firstMassif.slug);
      }
    });
  }, [location.pathname]);

  const trekkingMassifs =
    categories.filter((c) => c.groupType === 'trekking-massif').length > 0
      ? categories.filter((c) => c.groupType === 'trekking-massif').map((c) => ({
          id: c.slug,
          labelJa: c.nameJa,
          labelEn: c.nameEn.replace(/\bMassif\b/gi, 'Trek'),
          subtitle: locale === 'ja' ? c.subtitleJa || c.subtitleEn : c.subtitleEn,
        }))
      : ATLAS_REGION_GROUPS.map((g) => ({
          id: g.id,
          labelJa: g.labelJa,
          labelEn: g.labelEn,
          subtitle: regions.find((r) => r.id === g.id)?.altitudeRange ?? '',
        }));

  const activityCategories = useMemo(
    () => categories.filter((c) => c.groupType === 'activity-category'),
    [categories],
  );

  const activityExpeditions = useMemo(
    () => expeditions.filter((e) => e.navGroup === 'Activities'),
    [expeditions],
  );

  const tourExpeditions = useMemo(
    () =>
      expeditions.filter(
        (e) =>
          e.navGroup !== 'Activities' &&
          (e.navGroup === 'Tour' || (e.navGroup !== 'Trekking in Nepal' && isTourExpedition(e))),
      ),
    [expeditions],
  );

  const activeTourPreview = previewTour ?? tourExpeditions[0] ?? null;
  const activeActivityPreview =
    previewActivity ??
    activityExpeditions[0] ??
    expeditions.find((e) =>
      activityCategories.some((c) => e.category === c.slug || e.region === c.slug),
    ) ??
    tourExpeditions[0] ??
    null;

  const renderPreviewCard = (item: Expedition | null, colSpanClass = 'col-span-5') => {
    if (!item) {
      return (
        <div className={`${colSpanClass} flex flex-col justify-center bg-[#EAECEF] p-6`}>
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
            {locale === 'ja' ? '遠征アーカイブ' : 'EXPEDITION ARCHIVE'}
          </div>
          <p className="mt-2 font-serif text-xl text-[#0F1B2E]">
            {locale === 'ja'
              ? '2027年 ヒマラヤ遠征記録 — 準備中'
              : '2027 Himalayan Dossiers — Preparing Field Ledgers'}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {locale === 'ja'
              ? 'ルート詳細は現在公開準備中です。'
              : 'Published routes will appear here automatically.'}
          </p>
        </div>
      );
    }

    return (
      <div className={`${colSpanClass} flex flex-col justify-between bg-[#EAECEF] p-5 sm:p-6`}>
        <AnimatePresence mode="wait">
          <motion.div
            key={item.id}
            initial={{ opacity: 0.4, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0.4, y: -4 }}
            transition={{ duration: 0.16 }}
            className="flex h-full flex-col justify-between"
          >
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
                  {t('atlasPreview')}
                </span>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {item.maxAltitudeM.toLocaleString()}m
                </span>
              </div>
              <div className="relative h-40 w-full overflow-hidden rounded-md border border-slate-200 bg-[#0F1B2E] shadow-sm">
                {isCustomPhotoUrl(item.heroImage) ? (
                  <img
                    src={resolveMediaUrl(item.heroImage)}
                    alt={lt(item.title)}
                    onError={handleImageError}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <PhotoPlaceholderFrame title={lt(item.title)} />
                )}
                <div className="absolute bottom-2 left-2 rounded-md bg-[#080B12]/85 px-2.5 py-1 text-[12px] text-[#E6B85C] backdrop-blur-sm tabular-nums">
                  {item.gpsCoordinates}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-[#C69214]/35 bg-[#FDF8EC] px-2.5 py-0.5 text-[12px] font-medium text-[#9A6B16]">
                  {lt(item.kigoBadge)}
                </span>
                <span className="rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-[12px] font-semibold text-[#0F1B2E] tabular-nums">
                  {formatPrice(fromPrice(item).usd, fromPrice(item).jpy)}
                </span>
              </div>
              <p className="mt-2.5 line-clamp-2 text-[14px] leading-relaxed text-slate-600">
                {lt(item.subtitle)}
              </p>
            </div>

            <Link
              to={`/trek/${item.slug}`}
              onClick={() => setOpenMenu(null)}
              className="mt-4 flex items-center justify-between rounded-md bg-[#D9381E] px-4 py-2.5 text-[13px] font-semibold text-[#F8FAFC] shadow-[0_8px_20px_rgba(217,56,30,0.25)] transition-colors hover:bg-[#B91C1C]"
            >
              <span>{t('atlasOpenDossier')}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        </AnimatePresence>
      </div>
    );
  };

  const matchesMassif = (e: Expedition, massifId: string): boolean => {
    if (e.navGroup === 'Activities' || e.navGroup === 'Tour' || isTourExpedition(e)) return false;
    if (massifId === 'all') return true;
    const eff = resolveEffectiveRegion(e);
    if (eff === massifId) return true;
    if (massifId === 'manaslu-mustang' && eff === 'manaslu') return true;
    if (massifId === 'kanchenjunga-makalu' && eff === 'kanchenjunga') return true;
    if (massifId === 'dhaulagiri-dolpo' && eff === 'dhaulagiri') return true;
    return false;
  };

  const filteredTreks = expeditions.filter((e) => {
    if (!matchesMassif(e, activeRegion)) return false;
    if (megaGrade !== 'all' && e.grade !== megaGrade) return false;
    if (megaAlt === '5000+' && e.maxAltitudeM < 5000) return false;
    if (megaAlt === '<5000' && e.maxAltitudeM >= 5000) return false;
    const q = megaQuery.trim().toLowerCase();
    if (q) {
      const hay = `${e.title.en} ${e.title.ja} ${e.subtitle.en} ${e.maxAltitudeM}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const ebcExpedition = useMemo(
    () =>
      expeditions.find((e) => e.slug === 'everest-base-camp-trek') ??
      expeditions.find((e) => e.slug === 'everest-base-camp-kala-patthar') ??
      expeditions.find(
        (e) =>
          e.slug.includes('everest-base-camp') &&
          !e.slug.includes('helicopter') &&
          !e.slug.includes('gokyo'),
      ) ??
      expeditions.find((e) => e.title.en.toLowerCase().includes('everest base camp')) ??
      expeditions[0],
    [expeditions],
  );

  useEffect(() => {
    const first = filteredTreks[0] ?? expeditions.find((e) => matchesMassif(e, activeRegion));
    if (first) setPreviewTrek(first);
  }, [activeRegion, expeditions, megaGrade, megaAlt, megaQuery]);

  useEffect(() => {
    setOpenMenu(null);
    setSearchOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (navRef.current && !navRef.current.contains(target)) {
        setOpenMenu(null);
        if (!searchDrawerRef.current?.contains(target)) {
          setSearchOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const handleAnchorJump = (id: string) => {
    setOpenMenu(null);
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate(`/#${id}`);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const findMatchingSlug = (keywords: string[]): string | null => {
    const match = expeditions.find((e) => {
      const hay = `${e.slug} ${e.title.en} ${e.category ?? ''} ${e.navGroup ?? ''}`.toLowerCase();
      return keywords.some((kw) => hay.includes(kw));
    });
    return match ? `/trek/${match.slug}` : null;
  };

  const activitiesItems = [
    {
      title: { ja: 'ティーハウス・トレッキング', en: 'Teahouse Trekking' },
      desc: {
        ja: '木造山小屋と温かい食事で巡る王道ヒマラヤ縦走',
        en: 'Curated alpine lodges along Khumbu, Annapurna & Langtang',
      },
      action: () => handleAnchorJump('expeditions'),
    },
    {
      title: { ja: '6,000m峰ピーク・クライミング', en: 'Peak Climbing (6,000m+)' },
      desc: {
        ja: 'アイランドピーク・メラピーク等の公認ガイド登攀',
        en: 'NMA-guided ascents of Island Peak, Mera & Lobuche East',
      },
      action: () => {
        const target = findMatchingSlug(['island', 'mera', 'lobuche', 'peak', 'cho-la', 'three-high']);
        if (target) navigate(target);
        else handleAnchorJump('expeditions');
      },
    },
  ];

  return (
    <>
      <div ref={navRef} className="sticky top-0 z-[60]">
        {/* Main Header */}
        <header className="border-b border-slate-300/75 bg-[#F4F5F7]/95 text-[#0F1B2E] shadow-sm backdrop-blur-xl">
          <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-4 sm:px-8">
            {/* Brand Hanko Seal + Editorial Wordmark */}
            <Link to="/" className="group flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#D9381E] font-mincho text-lg font-semibold text-white shadow-sm transition-transform duration-300 group-hover:scale-105">
                山
              </div>
              <div className="leading-none">
                <div className="font-serif text-xl font-semibold tracking-[0.06em] text-[#0F1B2E]">
                  Himalaya Keshiki
                </div>
                <div className="mt-1 font-mincho text-[13px] font-medium tracking-[0.22em] text-[#9A6B16]">
                  ヒマラヤ景色
                </div>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden items-center gap-1 lg:flex xl:gap-2.5">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'trekking' ? null : 'trekking')}
                aria-expanded={openMenu === 'trekking'}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-md border px-3 py-2 text-[13px] font-semibold transition-all duration-200 ${
                  openMenu === 'trekking'
                    ? 'border-[#D9381E]/50 bg-[#FDF2F0] text-[#D9381E] shadow-sm'
                    : 'border-slate-300/90 bg-white/80 text-[#0F1B2E] hover:border-[#D9381E]/40 hover:bg-white'
                }`}
              >
                <span>{t('navTrekking')}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    openMenu === 'trekking' ? 'rotate-180 text-[#D9381E]' : 'text-slate-500'
                  }`}
                />
              </button>

              <Link
                to="/treks"
                className="whitespace-nowrap rounded-md px-2.5 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-200/70 hover:text-[#D9381E]"
              >
                {locale === 'ja' ? '全ルート' : 'All Treks'}
              </Link>

              {/* Tour Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === 'tour' ? null : 'tour')}
                  aria-expanded={openMenu === 'tour'}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
                    openMenu === 'tour'
                      ? 'bg-slate-200/80 text-[#D9381E]'
                      : 'text-slate-700 hover:bg-slate-200/70 hover:text-[#D9381E]'
                  }`}
                >
                  <span>{t('navTour')}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      openMenu === 'tour' ? 'rotate-180 text-[#D9381E]' : 'text-slate-500'
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {openMenu === 'tour' && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="absolute left-0 top-full mt-3 grid w-[760px] max-w-[calc(100vw-2rem)] grid-cols-12 overflow-hidden rounded-lg border border-slate-300/80 bg-[#F3F4F6] text-[#0F1B2E] shadow-[0_24px_56px_rgba(15,27,46,0.22)]"
                    >
                      <div className="col-span-7 border-r border-slate-200/80 p-4">
                        <div className="mb-2.5 flex items-center justify-between border-b border-slate-200/80 px-2 pb-2">
                          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
                            {locale === 'ja' ? 'ネパール・ツアー一覧' : 'Nepal Tours & Flights'}
                          </span>
                          <span className="rounded bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                            {tourExpeditions.length}
                          </span>
                        </div>

                        <div className="keshiki-scrollbar max-h-[340px] space-y-1.5 overflow-y-auto pr-1">
                          {tourExpeditions.length === 0 ? (
                            <div className="rounded-md bg-[#FAFBFD] px-3 py-4 text-center text-xs text-slate-500">
                              {locale === 'ja'
                                ? 'ツアー情報は現在準備中です。'
                                : 'Tour dossiers are currently being prepared.'}
                            </div>
                          ) : (
                            tourExpeditions.map((tour) => {
                              const selected = activeTourPreview?.id === tour.id;
                              return (
                                <Link
                                  key={tour.id}
                                  to={`/trek/${tour.slug}`}
                                  onMouseEnter={() => setPreviewTour(tour)}
                                  onClick={() => setOpenMenu(null)}
                                  className={`group/tour flex items-center justify-between rounded-md border px-3.5 py-2.5 transition-all ${
                                    selected
                                      ? 'border-[#D9381E]/45 bg-[#FDF2F0]/80 shadow-sm'
                                      : 'border-slate-200/90 bg-[#FAFBFD] hover:border-[#D9381E]/40 hover:bg-white'
                                  }`}
                                >
                                  <div className="min-w-0 pr-3">
                                    <div className="truncate text-sm font-semibold text-[#0F1B2E] group-hover/tour:text-[#D9381E]">
                                      {lt(tour.title)}
                                    </div>
                                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                                      <span>{tour.maxAltitudeM.toLocaleString()}m</span>
                                      <span>·</span>
                                      <span>
                                        {tour.durationDays === 1
                                          ? locale === 'ja'
                                            ? '1 日間'
                                            : '1 Day'
                                          : locale === 'ja'
                                            ? `${tour.durationDays} 日間`
                                            : `${tour.durationDays} Days`}
                                      </span>
                                      <span>·</span>
                                      <span className="font-semibold text-[#9A6B16]">
                                        {formatPrice(fromPrice(tour).usd, fromPrice(tour).jpy)}
                                      </span>
                                    </div>
                                  </div>
                                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#D9381E] opacity-60 transition-transform group-hover/tour:translate-x-0.5 group-hover/tour:opacity-100" />
                                </Link>
                              );
                            })
                          )}
                        </div>

                        <div className="mt-2.5 border-t border-slate-200/80 pt-2">
                          <Link
                            to="/tours-and-activities"
                            onClick={() => setOpenMenu(null)}
                            className="flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-semibold text-[#D9381E] transition-colors hover:bg-[#FAFBFD]"
                          >
                            <span>
                              {locale === 'ja'
                                ? 'すべてのツアー・アクティビティを見る'
                                : 'View All Tours & Other Activities'}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>

                      {renderPreviewCard(activeTourPreview, 'col-span-5')}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Activities Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === 'activities' ? null : 'activities')}
                  aria-expanded={openMenu === 'activities'}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
                    openMenu === 'activities'
                      ? 'bg-slate-200/80 text-[#D9381E]'
                      : 'text-slate-700 hover:bg-slate-200/70 hover:text-[#D9381E]'
                  }`}
                >
                  <span>{t('navActivities')}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      openMenu === 'activities' ? 'rotate-180 text-[#D9381E]' : 'text-slate-500'
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {openMenu === 'activities' && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="absolute left-0 top-full mt-3 grid w-[760px] max-w-[calc(100vw-2rem)] grid-cols-12 overflow-hidden rounded-lg border border-slate-300/80 bg-[#F3F4F6] text-[#0F1B2E] shadow-[0_24px_56px_rgba(15,27,46,0.22)]"
                    >
                      <div className="col-span-7 border-r border-slate-200/80 p-4">
                        <div className="keshiki-scrollbar max-h-[360px] space-y-2 overflow-y-auto pr-1">
                          {activityCategories.length > 0 ? (
                            <div className="space-y-1">
                              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#D9381E]">
                                {locale === 'ja' ? 'アクティビティカテゴリー' : 'Activity Categories'}
                              </div>
                              {activityCategories.map((cat) => {
                                const matched = expeditions.filter(
                                  (e) => e.category === cat.slug || e.region === cat.slug,
                                );
                                return (
                                  <button
                                    key={cat.id}
                                    type="button"
                                    onMouseEnter={() => {
                                      if (matched[0]) setPreviewActivity(matched[0]);
                                    }}
                                    onClick={() => {
                                      setOpenMenu(null);
                                      navigate(`/tours-and-activities?category=${encodeURIComponent(cat.slug)}`);
                                    }}
                                    className="flex w-full items-start justify-between rounded-md border border-transparent p-3 text-left transition-colors hover:border-slate-200 hover:bg-[#FAFBFD]"
                                  >
                                    <div className="min-w-0 pr-2">
                                      <div className="text-[13px] font-semibold text-[#0F1B2E]">
                                        {locale === 'ja' ? cat.nameJa : cat.nameEn}
                                      </div>
                                      {(cat.descriptionEn || cat.subtitleEn) && (
                                        <div className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                                          {cat.descriptionEn || cat.subtitleEn}
                                        </div>
                                      )}
                                    </div>
                                    <span className="shrink-0 rounded bg-slate-200/80 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                                      {matched.length}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            activitiesItems.map((item, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  setOpenMenu(null);
                                  item.action();
                                }}
                                className="block w-full rounded-md border border-transparent p-3 text-left transition-colors hover:border-slate-200 hover:bg-[#FAFBFD]"
                              >
                                <div className="text-[13px] font-semibold text-[#0F1B2E]">
                                  {lt(item.title)}
                                </div>
                                <div className="mt-0.5 text-xs leading-relaxed text-slate-600">
                                  {lt(item.desc)}
                                </div>
                              </button>
                            ))
                          )}
                          {activityExpeditions.length > 0 && (
                            <div className="mt-2 border-t border-slate-200/80 pt-2">
                              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#D9381E]">
                                {locale === 'ja' ? 'アクティビティコース' : 'Activity Dossiers'}
                              </div>
                              {activityExpeditions.map((act) => {
                                const selected = activeActivityPreview?.id === act.id;
                                return (
                                  <Link
                                    key={act.id}
                                    to={`/trek/${act.slug}`}
                                    onMouseEnter={() => setPreviewActivity(act)}
                                    onClick={() => setOpenMenu(null)}
                                    className={`flex items-center justify-between rounded-md border px-3 py-2 text-[13px] font-medium transition-colors ${
                                      selected
                                        ? 'border-[#D9381E]/45 bg-[#FDF2F0]/80 text-[#D9381E]'
                                        : 'border-transparent text-[#0F1B2E] hover:bg-[#FAFBFD] hover:text-[#D9381E]'
                                    }`}
                                  >
                                    <span className="truncate pr-2">{lt(act.title)}</span>
                                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#D9381E]" />
                                  </Link>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="mt-2.5 border-t border-slate-200/80 pt-2">
                          <Link
                            to="/tours-and-activities"
                            onClick={() => setOpenMenu(null)}
                            className="flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-semibold text-[#D9381E] transition-colors hover:bg-[#FAFBFD]"
                          >
                            <span>
                              {locale === 'ja'
                                ? 'すべてのツアー・アクティビティを見る'
                                : 'View All Tours & Other Activities'}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>

                      {renderPreviewCard(activeActivityPreview, 'col-span-5')}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Company Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === 'company' ? null : 'company')}
                  aria-expanded={openMenu === 'company'}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
                    openMenu === 'company'
                      ? 'bg-slate-200/80 text-[#D9381E]'
                      : 'text-slate-700 hover:bg-slate-200/70 hover:text-[#D9381E]'
                  }`}
                >
                  <span>{t('navCompany')}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      openMenu === 'company' ? 'rotate-180 text-[#D9381E]' : 'text-slate-500'
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {openMenu === 'company' && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="keshiki-scrollbar absolute left-0 top-full mt-3 max-h-[calc(100vh-100px)] w-72 overflow-y-auto rounded-xl border border-slate-300/80 bg-[#F3F4F6] p-2 text-[#0F1B2E] shadow-[0_24px_56px_rgba(15,27,46,0.22)]"
                    >
                      {COMPANY_PAGES.map((item) => (
                        <Link
                          key={item.slug}
                          to={`/company/${item.slug}`}
                          onClick={() => setOpenMenu(null)}
                          className="group/cmp flex items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-[14px] font-medium text-[#0F1B2E] transition-colors hover:bg-[#FAFBFD] hover:text-[#D9381E]"
                        >
                          <span>{lt(item.navTitle)}</span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover/cmp:translate-x-0.5 group-hover/cmp:text-[#D9381E]" />
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Link
                to="/blog"
                className="whitespace-nowrap rounded-md px-2.5 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-200/70 hover:text-[#D9381E]"
              >
                {t('navJournal')}
              </Link>

              <button
                type="button"
                onClick={() => handleAnchorJump('faqs')}
                className="whitespace-nowrap rounded-md px-2.5 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-200/70 hover:text-[#D9381E]"
              >
                {t('navFaqs')}
              </button>

              {/* Menu Bar Search Trigger */}
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setSearchOpen((v) => !v);
                }}
                aria-expanded={searchOpen}
                aria-label={locale === 'ja' ? '遠征を検索' : 'Search expeditions'}
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-2 text-[13px] font-medium transition-colors ${
                  searchOpen
                    ? 'border-[#D9381E]/50 bg-[#FDF2F0] text-[#D9381E]'
                    : 'border-slate-300/90 bg-white/80 text-[#0F1B2E] hover:border-[#D9381E]/40 hover:bg-white'
                }`}
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">
                  {locale === 'ja' ? '検索' : 'Search'}
                </span>
              </button>

              <Link
                to={ebcExpedition ? `/trek/${ebcExpedition.slug}` : '/#expeditions'}
                className="shrink-0 whitespace-nowrap rounded-md bg-[#D9381E] px-3 py-2 text-[13px] font-semibold text-white shadow-[0_6px_18px_rgba(217,56,30,0.28)] transition-all duration-200 hover:bg-[#B91C1C] xl:px-4"
              >
                {t('navQuickEbc')}
              </Link>
            </nav>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-300 bg-white/80 text-[#0F1B2E] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Viewport-Safe Centered 3-Pane Expedition Atlas (Desktop) */}
        <AnimatePresence>
          {openMenu === 'trekking' && (
            <div className="fixed left-1/2 top-[76px] z-[70] hidden w-[min(94vw,1180px)] -translate-x-1/2 lg:block">
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="w-full overflow-hidden rounded-lg border border-slate-300/80 bg-[#F3F4F6] text-[#0F1B2E] shadow-[0_28px_64px_rgba(15,27,46,0.24)]"
              >
                <div className="grid max-h-[min(78vh,540px)] grid-cols-12 divide-x divide-slate-200/90">
                  {/* Column 1: Regions / Treks (Scrollable) */}
                  <div className="col-span-4 flex flex-col p-5 sm:p-6">
                    <div className="mb-3.5 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
                        {t('atlasRegions')}
                      </span>
                      <span className="rounded bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                        {trekkingMassifs.length}
                      </span>
                    </div>
                    <div className="keshiki-scrollbar max-h-[430px] space-y-1.5 overflow-y-auto pr-1.5">
                      <button
                        type="button"
                        onMouseEnter={() => setActiveRegion('all')}
                        onClick={() => setActiveRegion('all')}
                        className={`flex w-full items-center justify-between rounded-md border px-3.5 py-3 text-left transition-all duration-150 ${
                          activeRegion === 'all'
                            ? 'border-slate-300/80 border-l-2 border-l-[#D9381E] bg-[#FAFBFD] text-[#0F1B2E] shadow-sm'
                            : 'border-transparent text-slate-700 hover:border-slate-200 hover:bg-[#FAFBFD]/70'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="truncate text-sm font-semibold text-[#0F1B2E]">
                            {locale === 'ja' ? 'すべてのトレッキング' : 'All Treks'}
                          </div>
                          <div className="mt-0.5 text-xs font-medium text-[#9A6B16]">
                            {locale === 'ja' ? '全ヒマラヤ山域' : 'Every Himalayan corridor'}
                          </div>
                        </div>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                            activeRegion === 'all'
                              ? 'bg-[#D9381E] text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {expeditions.filter((e) => matchesMassif(e, 'all')).length}
                        </span>
                      </button>

                      {trekkingMassifs.map((grp) => {
                        const meta = regions.find((r) => r.id === grp.id);
                        const active = grp.id === activeRegion;
                        const routeCount = expeditions.filter((e) => matchesMassif(e, grp.id)).length;
                        return (
                          <button
                            key={grp.id}
                            type="button"
                            onMouseEnter={() => setActiveRegion(grp.id)}
                            onClick={() => setActiveRegion(grp.id)}
                            className={`flex w-full items-center justify-between rounded-md border px-3.5 py-3 text-left transition-all duration-150 ${
                              active
                                ? 'border-slate-300/80 border-l-2 border-l-[#D9381E] bg-[#FAFBFD] text-[#0F1B2E] shadow-sm'
                                : 'border-transparent text-slate-700 hover:border-slate-200 hover:bg-[#FAFBFD]/70'
                            }`}
                          >
                            <div className="min-w-0 pr-2">
                              <div className="truncate text-sm font-semibold text-[#0F1B2E]">
                                {locale === 'ja' ? grp.labelJa : grp.labelEn}
                              </div>
                              <div className="mt-0.5 text-xs font-medium text-[#9A6B16]">
                                {grp.subtitle || meta?.altitudeRange || ''}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              {meta?.kanji && (
                                <span className="font-mincho text-xs text-slate-400">
                                  {meta.kanji}
                                </span>
                              )}
                              <span
                                className={`rounded px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                                  active
                                    ? 'bg-[#D9381E] text-white'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {routeCount}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Column 2: Filtered Treks (Scrollable with Filters & Custom Scrollbar) */}
                  <div className="col-span-4 flex flex-col p-5 sm:p-6">
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
                        {t('atlasRoutes')}
                      </span>
                      <span className="rounded bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                        {filteredTreks.length}{' '}
                        {locale === 'ja' ? 'ルート' : filteredTreks.length === 1 ? 'route' : 'routes'}
                      </span>
                    </div>

                    {/* Mega-Menu Route Filters */}
                    <div className="mb-3 space-y-1.5">
                      <input
                        type="text"
                        value={megaQuery}
                        onChange={(e) => setMegaQuery(e.target.value)}
                        placeholder={locale === 'ja' ? 'ルート名・標高で絞込...' : 'Filter routes...'}
                        className="w-full rounded-md border border-slate-300/80 bg-[#FAFBFD] px-2.5 py-1.5 text-xs text-[#0F1B2E] placeholder:text-slate-400 focus:border-[#D9381E] focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center gap-1">
                        {(['all', 'II', 'IV', 'IV+'] as const).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setMegaGrade(g)}
                            className={`rounded px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                              megaGrade === g
                                ? 'bg-[#0F1B2E] text-white'
                                : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {g === 'all' ? (locale === 'ja' ? '全級' : 'All Grades') : g}
                          </button>
                        ))}
                        {(['all', '5000+', '<5000'] as const).map((alt) => (
                          <button
                            key={alt}
                            type="button"
                            onClick={() => setMegaAlt(alt)}
                            className={`rounded px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                              megaAlt === alt
                                ? 'bg-[#D9381E] text-white'
                                : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {alt === 'all' ? (locale === 'ja' ? '全標高' : 'Any Alt') : alt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="keshiki-scrollbar max-h-[345px] space-y-2 overflow-y-auto pr-1.5">
                      {filteredTreks.length === 0 ? (
                        <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-center text-sm text-slate-500">
                          {locale === 'ja'
                            ? 'この山域のコースは現在準備中です。'
                            : 'Routes in this corridor are currently being prepared.'}
                        </div>
                      ) : (
                        filteredTreks.map((trek) => {
                          const selected = previewTrek?.id === trek.id;
                          return (
                            <Link
                              key={trek.id}
                              to={`/trek/${trek.slug}`}
                              onMouseEnter={() => setPreviewTrek(trek)}
                              className={`group/route block rounded-md border p-3.5 transition-all duration-150 ${
                                selected
                                  ? 'border-[#D9381E]/45 bg-[#FDF2F0]/80 shadow-sm'
                                  : 'border-slate-200/90 bg-[#FAFBFD] hover:translate-x-0.5 hover:border-slate-300 hover:bg-white'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <h4 className="text-sm font-semibold leading-snug text-[#0F1B2E] transition-colors group-hover/route:text-[#D9381E]">
                                  {lt(trek.title)}
                                </h4>
                                <span
                                  className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-semibold ${
                                    trek.grade === 'IV' || trek.grade === 'IV+'
                                      ? 'border border-[#D9381E]/25 bg-[#FDF2F0] text-[#D9381E]'
                                      : 'border border-slate-200 bg-slate-100 text-[#9A6B16]'
                                  }`}
                                >
                                  {trek.grade}
                                </span>
                              </div>
                              <div className="mt-2 flex items-center justify-between text-[13px] text-slate-600">
                                <div className="flex items-center gap-2.5 tabular-nums">
                                  <span>{trek.maxAltitudeM.toLocaleString()}m</span>
                                  <span className="text-slate-300">·</span>
                                  <span>
                                    {trek.durationDays === 1
                                      ? locale === 'ja'
                                        ? '1 日間'
                                        : '1 DAY'
                                      : locale === 'ja'
                                        ? `${trek.durationDays} 日間`
                                        : `${trek.durationDays} DAYS`}
                                  </span>
                                  <span className="text-slate-300">·</span>
                                  <span className="font-semibold text-[#9A6B16]">
                                    {formatPrice(fromPrice(trek).usd, fromPrice(trek).jpy)}
                                  </span>
                                </div>
                                <ArrowRight className="h-3.5 w-3.5 text-[#D9381E] opacity-0 transition-all group-hover/route:translate-x-0.5 group-hover/route:opacity-100" />
                              </div>
                            </Link>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Column 3: Live Base Camp Preview */}
                  {renderPreviewCard(previewTrek, 'col-span-4')}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Menu Bar Expandable Search Drawer */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            ref={searchDrawerRef}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="hidden border-b border-slate-300/80 bg-[#F3F4F6] text-[#0F1B2E] shadow-[0_24px_60px_rgba(15,27,46,0.22)] lg:block"
          >
            <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-8">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (searchResults.length > 0) {
                    setSearchOpen(false);
                    navigate(`/trek/${searchResults[0].slug}`);
                  }
                }}
                className="flex items-center gap-3 rounded-lg border border-slate-300/80 bg-[#FAFBFD] px-4 py-2.5 focus-within:border-[#D9381E]"
              >
                <Search className="h-4 w-4 shrink-0 text-[#D9381E]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    locale === 'ja'
                      ? '山名、コース名、山域、標高で検索 (例: Everest, 5545m, Mustang)...'
                      : 'Search peak, trek, region, or altitude (e.g. Everest, 5545m, Mustang)...'
                  }
                  aria-label="Search Himalayan expeditions"
                  className="w-full bg-transparent text-sm text-[#0F1B2E] placeholder:text-slate-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-[#0F1B2E]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/70 hover:text-[#0F1B2E]"
                >
                  ESC
                </button>
              </form>

              <div className="keshiki-scrollbar mt-3 max-h-[300px] overflow-y-auto pr-1">
                {searchResults.length === 0 ? (
                  <div className="px-2 py-4 text-sm text-slate-500">
                    {locale === 'ja'
                      ? '該当する遠征ルートが見つかりませんでした。'
                      : 'No matching expeditions found.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
                    {searchResults.map((exp) => (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(`/trek/${exp.slug}`);
                        }}
                        className="group flex items-center justify-between rounded-lg border border-slate-200/90 bg-[#FAFBFD] px-3.5 py-2.5 text-left transition-colors hover:border-[#D9381E]/40 hover:bg-white"
                      >
                        <div className="min-w-0 pr-3">
                          <div className="truncate text-sm font-semibold text-[#0F1B2E] group-hover:text-[#D9381E]">
                            {lt(exp.title)}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                            {exp.region.toUpperCase()} · {exp.durationDays}{' '}
                            {locale === 'ja' ? '日間' : 'Days'} ·{' '}
                            {exp.maxAltitudeM.toLocaleString()}m
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#9A6B16] tabular-nums">
                          {formatPrice(fromPrice(exp).usd, fromPrice(exp).jpy)}
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Full-Height Slide-Over Drawer (< lg) */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-[#080B12]/80 backdrop-blur-sm lg:hidden"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="ml-auto flex h-full w-full max-w-sm flex-col justify-between overflow-y-auto border-l border-slate-300/80 bg-[#F3F4F6] p-6 text-[#0F1B2E]"
            >
              <div>
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D9381E] font-mincho text-sm font-semibold text-white">
                      山
                    </span>
                    <span className="font-serif text-lg font-semibold text-[#0F1B2E]">
                      Himalaya Keshiki
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="rounded-xl border border-slate-300 bg-[#FAFBFD] p-2 text-[#0F1B2E] hover:bg-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Language & Currency Switchers */}
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={toggleLocale}
                    className="rounded-xl border border-slate-300/80 bg-[#FAFBFD] py-2 text-xs font-semibold text-[#0F1B2E] hover:bg-white"
                  >
                    {locale === 'ja' ? '日本語 (Active)' : 'Switch to 日本語'}
                  </button>
                  <button
                    type="button"
                    onClick={toggleCurrency}
                    className="rounded-xl border border-slate-300/80 bg-[#FAFBFD] py-2 text-xs font-semibold text-[#9A6B16] hover:bg-white"
                  >
                    {currency === 'JPY' ? '¥ JPY' : '$ USD'}
                  </button>
                </div>

                {/* Mobile Search */}
                <div className="mt-4">
                  <div className="flex items-center gap-2 rounded-lg border border-slate-300/80 bg-[#FAFBFD] px-3 py-2">
                    <Search className="h-4 w-4 shrink-0 text-[#D9381E]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        locale === 'ja' ? '遠征ルートを検索...' : 'Search expeditions...'
                      }
                      aria-label="Search expeditions"
                      className="w-full bg-transparent text-xs text-[#0F1B2E] placeholder:text-slate-400 focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="text-slate-400 hover:text-[#0F1B2E]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  {searchQuery.trim().length > 0 && (
                    <div className="keshiki-scrollbar mt-2 max-h-48 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-[#FAFBFD] p-2">
                      {searchResults.length === 0 ? (
                        <div className="px-2 py-2 text-xs text-slate-500">
                          {locale === 'ja'
                            ? '見つかりませんでした。'
                            : 'No matching routes.'}
                        </div>
                      ) : (
                        searchResults.map((exp) => (
                          <Link
                            key={exp.id}
                            to={`/trek/${exp.slug}`}
                            onClick={() => {
                              setSearchQuery('');
                              setMobileOpen(false);
                            }}
                            className="flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium text-[#0F1B2E] hover:bg-slate-200/60"
                          >
                            <span className="truncate pr-2">{lt(exp.title)}</span>
                            <span className="shrink-0 font-semibold text-[#9A6B16] tabular-nums">
                              {exp.maxAltitudeM.toLocaleString()}m
                            </span>
                          </Link>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* All Treks Quick Link */}
                <Link
                  to="/treks"
                  onClick={() => setMobileOpen(false)}
                  className="mt-4 flex items-center justify-between rounded-lg bg-[#D9381E] px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm"
                >
                  <span>{locale === 'ja' ? 'すべてのトレッキングを見る' : 'Browse All Treks'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>

                {/* Accordion Region Menus */}
                <div className="mt-5 space-y-2">
                  <div className="text-xs font-semibold tracking-wider text-[#D9381E]">
                    {t('navTrekking')}
                  </div>
                  {trekkingMassifs.map((grp) => {
                    const meta = regions.find((r) => r.id === grp.id);
                    const isOpen = mobileExpandedRegion === grp.id;
                    const treks = expeditions.filter((e) => matchesMassif(e, grp.id));
                    return (
                      <div
                        key={grp.id}
                        className="overflow-hidden rounded-xl border border-slate-200/90 bg-[#FAFBFD]"
                      >
                        <button
                          type="button"
                          onClick={() => setMobileExpandedRegion(isOpen ? null : grp.id)}
                          className="flex w-full items-center justify-between px-3.5 py-3 text-left"
                        >
                          <div>
                            <div className="text-sm font-semibold text-[#0F1B2E]">
                              {locale === 'ja' ? grp.labelJa : grp.labelEn}
                            </div>
                            <div className="text-[13px] font-medium text-[#9A6B16]">
                              {grp.subtitle || meta?.altitudeRange || ''}
                            </div>
                          </div>
                          <ChevronDown
                            className={`h-4 w-4 text-[#D9381E] transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="space-y-1 border-t border-slate-200/80 px-3 py-2">
                            {treks.map((trek) => (
                              <Link
                                key={trek.id}
                                to={`/trek/${trek.slug}`}
                                onClick={() => setMobileOpen(false)}
                                className="flex items-center justify-between py-2 text-xs font-medium text-slate-700 hover:text-[#D9381E]"
                              >
                                <span className="pr-2">{lt(trek.title)}</span>
                                <span className="shrink-0 text-[13px] font-semibold text-[#9A6B16]">
                                  {trek.maxAltitudeM}m
                                </span>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Mobile Tour Section */}
                {tourExpeditions.length > 0 && (
                  <div className="mt-6 space-y-2 border-t border-slate-200 pt-4">
                    <div className="text-xs font-semibold tracking-wider text-[#D9381E]">
                      {t('navTour')} ({tourExpeditions.length})
                    </div>
                    <div className="space-y-1 rounded-xl border border-slate-200/90 bg-[#FAFBFD] px-3 py-2">
                      {tourExpeditions.map((tour) => (
                        <Link
                          key={tour.id}
                          to={`/trek/${tour.slug}`}
                          onClick={() => setMobileOpen(false)}
                          className="flex items-center justify-between py-2 text-xs font-medium text-slate-700 hover:text-[#D9381E]"
                        >
                          <span className="truncate pr-2">{lt(tour.title)}</span>
                          <span className="shrink-0 text-[13px] font-semibold text-[#9A6B16] tabular-nums">
                            {tour.durationDays}d
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Mobile Company Links */}
                <div className="mt-6 space-y-2 border-t border-slate-200 pt-4">
                  <div className="text-xs font-semibold tracking-wider text-[#D9381E]">
                    {t('navCompany')}
                  </div>
                  <div className="space-y-0.5 rounded-xl border border-slate-200/90 bg-[#FAFBFD] p-2">
                    {COMPANY_PAGES.map((item) => (
                      <Link
                        key={item.slug}
                        to={`/company/${item.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium text-[#0F1B2E] hover:bg-slate-200/60 hover:text-[#D9381E]"
                      >
                        <span>{lt(item.navTitle)}</span>
                        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Quick Section Links */}
                <div className="mt-6 space-y-2 border-t border-slate-200 pt-4">
                  <Link
                    to="/blog"
                    onClick={() => setMobileOpen(false)}
                    className="block w-full py-1.5 text-left text-sm font-medium text-[#0F1B2E] hover:text-[#D9381E]"
                  >
                    {t('navJournal')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleAnchorJump('photo-albums')}
                    className="block w-full py-1.5 text-left text-sm font-medium text-[#0F1B2E] hover:text-[#D9381E]"
                  >
                    {t('albumsTitle')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAnchorJump('faqs')}
                    className="block w-full py-1.5 text-left text-sm font-medium text-[#0F1B2E] hover:text-[#D9381E]"
                  >
                    {t('navFaqs')}
                  </button>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-200 pt-4 text-xs text-slate-500">
                Thamel, Kathmandu · Nepal
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
