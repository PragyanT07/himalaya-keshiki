import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Compass,
  Search,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { fetchExpeditions, resolveMediaUrl } from '../services/api';
import { EditableImageSlot } from './EditableImageSlot';
import type { Expedition, RegionId } from '../types/api';
import { handleImageError } from '../utils/media';
import { fromPrice } from '../utils/pricing';

interface RouteIndexItem {
  slug: string;
  label: string;
  altitudeM: number;
  altitudeLabel: string;
}

const ROUTE_INDEX: RouteIndexItem[] = [
  { slug: 'mardi-himal-ridge-machhapuchhre', label: 'Mardi Himal', altitudeM: 4500, altitudeLabel: '4,500m' },
  { slug: 'langtang-valley-tserko-ri', label: 'Tserko Ri', altitudeM: 4984, altitudeLabel: '4,984m' },
  { slug: 'manaslu-circuit-larkya-la', label: 'Larkya La', altitudeM: 5106, altitudeLabel: '5,106m' },
  { slug: 'annapurna-circuit-thorong-la', label: 'Thorong La', altitudeM: 5416, altitudeLabel: '5,416m' },
  { slug: 'gokyo-lakes-cho-la-pass', label: 'Cho La', altitudeM: 5420, altitudeLabel: '5,420m' },
  { slug: 'everest-base-camp-kala-patthar', label: 'Kala Patthar', altitudeM: 5545, altitudeLabel: '5,545m' },
];

const REGION_OPTIONS: {
  value: 'all' | RegionId;
  label: { ja: string; en: string };
  sub: { ja: string; en: string };
}[] = [
  {
    value: 'all',
    label: { ja: '全山域', en: 'All Regions' },
    sub: { ja: 'ネパール全6遠征ルート', en: 'All 6 flagship expeditions' },
  },
  {
    value: 'everest',
    label: { ja: 'エベレスト / クンブ', en: 'Everest / Khumbu' },
    sub: { ja: '5,364m – 5,545m · 2ルート', en: '5,364m – 5,545m · 2 Routes' },
  },
  {
    value: 'annapurna',
    label: { ja: 'アンナプルナ山群', en: 'Annapurna Massif' },
    sub: { ja: '4,500m – 5,416m · 2ルート', en: '4,500m – 5,416m · 2 Routes' },
  },
  {
    value: 'langtang',
    label: { ja: 'ランタン谷', en: 'Langtang Valley' },
    sub: { ja: '4,984m · 国内線不要', en: '4,984m · Overland access' },
  },
  {
    value: 'manaslu',
    label: { ja: 'マナスル山群', en: 'Manaslu Circuit' },
    sub: { ja: '5,106m · 特別許可エリア', en: '5,106m · Restricted trail' },
  },
];

const SEASON_OPTIONS: {
  value: 'all' | 'spring' | 'autumn';
  label: { ja: string; en: string };
  sub: { ja: string; en: string };
}[] = [
  {
    value: 'all',
    label: { ja: '全季節', en: 'All Seasons' },
    sub: { ja: '春・秋の最適シーズン', en: 'Spring & Autumn windows' },
  },
  {
    value: 'spring',
    label: { ja: '春 (3月 – 5月)', en: 'Spring (Mar – May)' },
    sub: { ja: '石楠花と安定した午前晴天', en: 'Rhododendrons & mild mornings' },
  },
  {
    value: 'autumn',
    label: { ja: '秋 (10月 – 11月)', en: 'Autumn (Oct – Nov)' },
    sub: { ja: '澄み渡る秋晴れと最高視界', en: 'Crystal skies & peak visibility' },
  },
];

const GOLDEN_BACKDROPS: Record<string, string> = {
  'everest-base-camp-kala-patthar':
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=2200&q=90',
  'gokyo-lakes-cho-la-pass':
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=2200&q=90',
  'annapurna-circuit-thorong-la':
    'https://images.unsplash.com/photo-1585409677983-0f6c41ca9c3b?auto=format&fit=crop&w=2200&q=90',
  'manaslu-circuit-larkya-la':
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2200&q=90',
  'langtang-valley-tserko-ri':
    'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2200&q=90',
  'mardi-himal-ridge-machhapuchhre':
    'https://images.unsplash.com/photo-1486911278844-a81c5267e227?auto=format&fit=crop&w=2200&q=90',
};

export const HeroSkyline: React.FC<{ sectionData?: Record<string, unknown> }> = ({
  sectionData,
}) => {
  const { locale, lt, formatPrice, t } = useLocale();
  const cmsStr = (key: string, fallback: string) =>
    typeof sectionData?.[key] === 'string' && (sectionData[key] as string).trim()
      ? (sectionData[key] as string)
      : fallback;
  const navigate = useNavigate();
  const heroRef = useRef<HTMLElement>(null);
  const searchWrapperRef = useRef<HTMLDivElement>(null);

  const [expeditions, setExpeditions] = useState<Expedition[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('everest-base-camp-kala-patthar');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    fetchExpeditions().then(setExpeditions);
  }, []);
  const [openPopover, setOpenPopover] = useState<'search' | 'region' | 'season' | null>(null);
  const [finderRegion, setFinderRegion] = useState<'all' | RegionId>('all');
  const [finderSeason, setFinderSeason] = useState<'all' | 'spring' | 'autumn'>('all');

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);

  // Click-outside & Escape key dismissal for search & custom popovers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPopover(null);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  const activeTrek =
    expeditions.find((e) => e.slug === selectedSlug) ?? expeditions[0];

  const backdropUrl =
    (activeTrek ? GOLDEN_BACKDROPS[activeTrek.slug] : undefined) ??
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=2200&q=90';

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expeditions.filter((exp) => {
      if (finderRegion !== 'all' && exp.region !== finderRegion) return false;
      if (finderSeason === 'spring' && !exp.bestWindows.en.toLowerCase().includes('mar')) {
        if (!exp.bestWindows.en.toLowerCase().includes('apr')) return false;
      }
      if (finderSeason === 'autumn' && !exp.bestWindows.en.toLowerCase().includes('oct')) {
        if (!exp.bestWindows.en.toLowerCase().includes('sep')) return false;
      }
      if (!q) return true;
      const haystack = `${exp.title.en} ${exp.title.ja} ${exp.subtitle.en} ${exp.region} ${exp.maxAltitudeM}m ${exp.maxAltitudeM}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [expeditions, searchQuery, finderRegion, finderSeason]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOpenPopover(null);
    if (searchQuery.trim() && searchResults.length > 0) {
      navigate(`/trek/${searchResults[0].slug}`);
      return;
    }
    if (finderRegion !== 'all') {
      const firstInRegion = expeditions.find((exp) => exp.region === finderRegion);
      if (firstInRegion) setSelectedSlug(firstInRegion.slug);
    }
    document.getElementById('expeditions')?.scrollIntoView({ behavior: 'smooth' });
  };

  const activeRegionOption =
    REGION_OPTIONS.find((r) => r.value === finderRegion) ?? REGION_OPTIONS[0];
  const activeSeasonOption =
    SEASON_OPTIONS.find((s) => s.value === finderSeason) ?? SEASON_OPTIONS[0];

  return (
    <section
      ref={heroRef}
      className="relative flex min-h-[calc(100svh-104px)] flex-col justify-between overflow-hidden bg-[#0A1222] pt-6 pb-6 sm:pt-8 sm:pb-8"
    >
      {/* Luminous Golden-Hour Himalayan Snow-Peak Backdrop */}
      <motion.div style={{ y: bgY }} className="pointer-events-none absolute inset-0">
        <AnimatePresence mode="wait">
          <motion.img
            key={backdropUrl}
            src={resolveMediaUrl(backdropUrl)}
            alt={activeTrek ? lt(activeTrek.title) : 'Himalaya Keshiki'}
            onError={handleImageError}
            initial={{ opacity: 0.55 }}
            animate={{ opacity: 0.85 }}
            exit={{ opacity: 0.45 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="h-full w-full scale-105 object-cover"
          />
        </AnimatePresence>
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(110deg, rgba(10, 18, 34, 0.84) 0%, rgba(14, 25, 46, 0.48) 50%, rgba(10, 18, 34, 0.72) 100%)',
          }}
        />
      </motion.div>

      {/* Main Editorial Stage (z-30) */}
      <div className="relative z-30 mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-8 px-4 py-4 sm:px-8 lg:grid-cols-12 lg:py-6">
        {/* Left: Literary Headline + Framed Tategaki + Custom Popover Search Console */}
        <div className="flex items-start gap-6 lg:col-span-7">
          {/* Framed Vertical Tategaki Calligraphy */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="hidden shrink-0 flex-col items-center rounded-md border border-[#C69214]/40 bg-[#0A1222]/45 px-2.5 py-3.5 backdrop-blur-md sm:flex"
          >
            <span className="mb-3 flex h-6 w-6 items-center justify-center rounded-md bg-[#D9381E] font-mincho text-xs font-semibold text-[#F8FAFC]">
              山
            </span>
            <p className="tategaki font-mincho text-sm text-[#E6B85C]">
              {cmsStr('tategakiJa', '神々の座、白き峰々へ')}
            </p>
          </motion.div>

          <div className="w-full max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/16 bg-[#0A1222]/55 px-3 py-1 text-xs text-slate-100 backdrop-blur-md">
                <Compass className="h-3.5 w-3.5 text-[#E6B85C]" />
                <span>{cmsStr('badgeLocation', 'Thamel, Kathmandu')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/16 bg-[#0A1222]/55 px-3 py-1 text-xs text-slate-100 backdrop-blur-md">
                <Star className="h-3.5 w-3.5 fill-[#E6B85C] text-[#E6B85C]" />
                <span>{cmsStr('badgeRating', '4.95 Verified Rating')}</span>
              </span>
            </div>

            <h1
              className={`mt-5 leading-[1.08] tracking-tight text-[#F8FAFC] ${
                locale === 'ja' ? 'font-mincho font-semibold' : 'font-serif font-medium'
              }`}
              style={{ fontSize: 'clamp(2.5rem, 4.9vw, 4.5rem)' }}
            >
              {locale === 'ja' ? (
                <>
                  {cmsStr('headlineJaLine1', '神々の座へ、')}
                  <br />
                  <span className="bg-gradient-to-r from-[#F5D076] via-[#E6B85C] to-[#C69214] bg-clip-text text-transparent">
                    {cmsStr('headlineJaLine2', '静謐なる歩みを。')}
                  </span>
                </>
              ) : (
                <>
                  {cmsStr('headlineEnLine1', 'In Reverence')}
                  <br />
                  <span className="bg-gradient-to-r from-[#F5D076] via-[#E6B85C] to-[#C69214] bg-clip-text italic text-transparent">
                    {cmsStr('headlineEnLine2', 'of High Silence.')}
                  </span>
                </>
              )}
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-100/90 sm:text-base">
              {locale === 'ja'
                ? cmsStr('subtitleJa', t('heroSubtitle'))
                : cmsStr('subtitleEn', t('heroSubtitle'))}
            </p>

            {/* Interactive Search & Custom Popover Console (relative z-30) */}
            <div ref={searchWrapperRef} className="relative z-30 mt-6">
              <form
                onSubmit={handleSearchSubmit}
                className="grid grid-cols-1 gap-2 rounded-lg border border-white/40 bg-white/95 p-2 text-slate-900 shadow-[0_20px_50px_rgba(8,18,36,0.35)] backdrop-blur-xl lg:grid-cols-12 lg:items-center"
              >
                {/* Col 1: Live Keyword Search Input */}
                <div className="relative flex items-center rounded-md px-3 py-2 transition-colors hover:bg-slate-100/80 lg:col-span-4">
                  <Search className="mr-2.5 h-4 w-4 shrink-0 text-slate-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onFocus={() => setOpenPopover('search')}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setOpenPopover('search');
                    }}
                    placeholder={
                      locale === 'ja'
                        ? '山名・コース名で検索...'
                        : 'Search peak, trek, or pass...'
                    }
                    aria-label="Search Himalayan expeditions"
                    className="w-full bg-transparent text-xs font-medium text-slate-900 placeholder:text-slate-500 focus:outline-none sm:text-sm"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="ml-1 text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Col 2: Custom Popover Region Dropdown */}
                <div className="relative border-t border-slate-200 lg:col-span-3 lg:border-l lg:border-t-0">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenPopover(openPopover === 'region' ? null : 'region')
                    }
                    aria-expanded={openPopover === 'region'}
                    aria-label="Select region"
                    className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-left transition-colors hover:bg-slate-100/80"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold tracking-wider text-slate-500">
                        {locale === 'ja' ? '山域' : 'REGION'}
                      </div>
                      <div className="truncate text-xs font-semibold text-slate-900 sm:text-sm">
                        {lt(activeRegionOption.label)}
                      </div>
                    </div>
                    <ChevronDown
                      className={`ml-2 h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                        openPopover === 'region' ? 'rotate-180 text-[#D9381E]' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {openPopover === 'region' && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16 }}
                        className="absolute left-0 top-full z-50 mt-2.5 min-w-[260px] rounded-lg border border-white/15 bg-[#0D1626]/95 p-1.5 shadow-[0_24px_48px_rgba(0,0,0,0.6)] backdrop-blur-xl"
                      >
                        {REGION_OPTIONS.map((opt) => {
                          const isSelected = opt.value === finderRegion;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setFinderRegion(opt.value);
                                setOpenPopover(null);
                              }}
                              className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left transition-colors ${
                                isSelected
                                  ? 'bg-white/10 text-white'
                                  : 'text-slate-200 hover:bg-white/[0.06]'
                              }`}
                            >
                              <div>
                                <div className="text-sm font-semibold">{lt(opt.label)}</div>
                                <div className="mt-0.5 text-[13px] text-slate-400">
                                  {lt(opt.sub)}
                                </div>
                              </div>
                              {isSelected && <Check className="h-3.5 w-3.5 text-[#E6B85C]" />}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Col 3: Custom Popover Season Dropdown */}
                <div className="relative border-t border-slate-200 lg:col-span-3 lg:border-l lg:border-t-0">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenPopover(openPopover === 'season' ? null : 'season')
                    }
                    aria-expanded={openPopover === 'season'}
                    aria-label="Select season"
                    className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-left transition-colors hover:bg-slate-100/80"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold tracking-wider text-slate-500">
                        {locale === 'ja' ? '季節' : 'SEASON'}
                      </div>
                      <div className="truncate text-xs font-semibold text-slate-900 sm:text-sm">
                        {lt(activeSeasonOption.label)}
                      </div>
                    </div>
                    <ChevronDown
                      className={`ml-2 h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                        openPopover === 'season' ? 'rotate-180 text-[#D9381E]' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {openPopover === 'season' && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16 }}
                        className="absolute left-0 top-full z-50 mt-2.5 min-w-[250px] rounded-lg border border-white/15 bg-[#0D1626]/95 p-1.5 shadow-[0_24px_48px_rgba(0,0,0,0.6)] backdrop-blur-xl"
                      >
                        {SEASON_OPTIONS.map((opt) => {
                          const isSelected = opt.value === finderSeason;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setFinderSeason(opt.value);
                                setOpenPopover(null);
                              }}
                              className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left transition-colors ${
                                isSelected
                                  ? 'bg-white/10 text-white'
                                  : 'text-slate-200 hover:bg-white/[0.06]'
                              }`}
                            >
                              <div>
                                <div className="text-sm font-semibold">{lt(opt.label)}</div>
                                <div className="mt-0.5 text-[13px] text-slate-400">
                                  {lt(opt.sub)}
                                </div>
                              </div>
                              {isSelected && <Check className="h-3.5 w-3.5 text-[#E6B85C]" />}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Col 4: Primary CTA Button */}
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#D9381E] px-4 py-3 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(217,56,30,0.3)] transition-colors hover:bg-[#B91C1C] lg:col-span-2"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>{locale === 'ja' ? '検索する' : 'Search Treks'}</span>
                </button>
              </form>

              {/* Live Keyword Search Dropdown */}
              <AnimatePresence>
                {openPopover === 'search' && searchQuery.trim().length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-lg border border-white/20 bg-[#0D1626] p-2 shadow-[0_24px_48px_rgba(0,0,0,0.65)]"
                  >
                    {searchResults.length === 0 ? (
                      <div className="px-3 py-3 text-xs text-slate-300">
                        {locale === 'ja'
                          ? '該当する遠征が見つかりませんでした。'
                          : 'No matching expeditions found.'}
                      </div>
                    ) : (
                      <div className="divide-y divide-white/10">
                        {searchResults.map((exp) => (
                          <button
                            key={exp.id}
                            type="button"
                            onClick={() => {
                              setOpenPopover(null);
                              navigate(`/trek/${exp.slug}`);
                            }}
                            className="flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left transition-colors hover:bg-white/10"
                          >
                            <div>
                              <div className="text-sm font-medium text-[#F8FAFC]">
                                {lt(exp.title)}
                              </div>
                              <div className="mt-0.5 text-xs text-slate-300">
                                {exp.region.toUpperCase()} · {exp.durationDays}{' '}
                                {locale === 'ja' ? '日間' : 'Days'} ·{' '}
                                {exp.maxAltitudeM.toLocaleString()}m
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#E6B85C]">
                              <span>
                                {formatPrice(
                                  fromPrice(exp).usd,
                                  fromPrice(exp).jpy,
                                )}
                              </span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="mt-4 flex items-center gap-2 text-[13px] text-slate-200/90">
              <ShieldCheck className="h-3.5 w-3.5 text-[#E6B85C]" />
              <span>
                {locale === 'ja'
                  ? '朝夕SpO2測定 · 1:4 NMA公認ガイド · 荷量20kg遵守'
                  : 'Twice-daily SpO2 · 1:4 NMA Sherpa ratio · 20kg porter cap'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Refined Frosted Shoji Preview Card (or dignified empty-catalog placeholder) */}
        {activeTrek ? (
        <div className="lg:col-span-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTrek.slug}
              initial={{ opacity: 0.5, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0.5, y: -6 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="rounded-lg border border-white/16 bg-[#0E1A2E]/65 p-5 shadow-[0_20px_50px_rgba(8,18,36,0.45)] ring-1 ring-white/15 backdrop-blur-xl"
            >
              <EditableImageSlot
                label={`Hero Cover · ${lt(activeTrek.title)}`}
                targetType="expedition_hero"
                targetId={activeTrek.slug}
                slotKind="hero"
                currentUrl={activeTrek.heroImage}
                badgePosition="top-right"
                onUpdated={() => {
                  fetchExpeditions().then(setExpeditions);
                }}
              >
                <div className="group relative aspect-[16/10] w-full overflow-hidden rounded-md ring-1 ring-white/15">
                  <img
                    src={resolveMediaUrl(activeTrek.heroImage)}
                    alt={activeTrek ? lt(activeTrek.title) : 'Himalaya Keshiki'}
                    onError={handleImageError}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A1222]/65 via-transparent to-transparent" />
                  <div className="absolute left-3 top-3 rounded-md border border-white/16 bg-[#0A1222]/75 px-2.5 py-1 text-[13px] font-medium text-slate-100 backdrop-blur-md">
                    {lt(activeTrek.kigoBadge)}
                  </div>
                </div>
              </EditableImageSlot>

              <div className="mt-4">
                <h2
                  className={`text-2xl leading-snug text-[#F8FAFC] ${
                    locale === 'ja' ? 'font-mincho font-semibold' : 'font-serif font-medium'
                  }`}
                >
                  {lt(activeTrek.title)}
                </h2>

                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px] text-slate-200">
                  <span>
                    {activeTrek.durationDays} {locale === 'ja' ? '日間' : 'Days'}
                  </span>
                  <span className="text-[#E6B85C]">·</span>
                  <span>{activeTrek.maxAltitudeM.toLocaleString()}m</span>
                  <span className="text-[#E6B85C]">·</span>
                  <span className="text-[#E6B85C]">
                    {locale === 'ja' ? '' : 'From '}
                    {formatPrice(
                      fromPrice(activeTrek).usd,
                      fromPrice(activeTrek).jpy,
                    )}
                  </span>
                </div>

                <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-slate-200/85">
                  {lt(activeTrek.subtitle)}
                </p>

                <Link
                  to={`/trek/${activeTrek.slug}`}
                  className="mt-4 flex w-full items-center justify-between rounded-md bg-[#D9381E] px-4 py-3 text-sm font-semibold text-[#F8FAFC] shadow-[0_8px_20px_rgba(217,56,30,0.28)] transition-colors hover:bg-[#B91C1C]"
                >
                  <span>{locale === 'ja' ? '遠征を見る' : 'Explore Expedition'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
        ) : (
        <div className="lg:col-span-5">
          <div className="rounded-lg border border-white/16 bg-[#0E1A2E]/65 p-6 shadow-[0_20px_50px_rgba(8,18,36,0.45)] ring-1 ring-white/15 backdrop-blur-xl">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E6B85C]">
              {locale === 'ja' ? '2027年 遠征アーカイブ' : '2027 EXPEDITION ARCHIVE'}
            </div>
            <h2
              className={`mt-2.5 text-2xl leading-snug text-[#F8FAFC] ${
                locale === 'ja' ? 'font-mincho font-semibold' : 'font-serif font-medium'
              }`}
            >
              {locale === 'ja'
                ? '2027年 ヒマラヤ遠征記録 — 準備中'
                : '2027 Himalayan Dossiers — Preparing Field Ledgers'}
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-slate-200/85">
              {locale === 'ja'
                ? 'ルート詳細、高度順応プロフィール、2027年催行日程を現在編成中です。'
                : 'High-altitude routes, acclimatization profiles, and 2027 departure schedules are currently being curated.'}
            </p>
          </div>
        </div>
        )}
      </div>

      {/* Japanese Alpine Altimeter & Elevation Stem Stage (z-10, zero boxes, zero triangles) */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pt-6 pb-8 sm:px-6 lg:px-8">
        <div className="no-scrollbar overflow-x-auto pt-4 pb-2">
          <div className="relative mx-auto min-w-[780px]">
            {/* 6 Vertical Elevation Stems */}
            <div className="relative flex h-[152px] items-end justify-between px-6 sm:px-10">
              {ROUTE_INDEX.map((item) => {
                const isSelected = item.slug === selectedSlug;
                const stemHeightPx = Math.round(
                  44 + ((item.altitudeM - 4500) / (5545 - 4500)) * (96 - 44),
                );
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onMouseEnter={() => setSelectedSlug(item.slug)}
                    onClick={() => setSelectedSlug(item.slug)}
                    className="group relative flex flex-col items-center justify-end px-2 focus:outline-none"
                  >
                    {/* Floating Unboxed Typographic Label Above Stem Tip */}
                    <div className="mb-2.5 text-center transition-transform duration-200 group-hover:-translate-y-0.5">
                      <div
                        className={`whitespace-nowrap text-[13px] font-medium transition-colors sm:text-sm ${
                          isSelected
                            ? 'text-white'
                            : 'text-white/80 group-hover:text-white'
                        }`}
                      >
                        {item.label}
                      </div>
                      <div
                        className={`mt-0.5 text-xs font-medium tabular-nums transition-colors ${
                          isSelected
                            ? 'text-[#F5D076]'
                            : 'text-[#E6B85C]/85 group-hover:text-[#F5D076]'
                        }`}
                      >
                        {item.altitudeLabel}
                      </div>
                    </div>

                    {/* Summit Diamond Beacon */}
                    <div className="relative flex h-4 w-4 items-center justify-center">
                      {isSelected && (
                        <motion.span
                          layoutId="active-altimeter-ring"
                          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                          className="absolute inset-0 rounded-full border border-[#D9381E]/85"
                        />
                      )}
                      <span
                        className={`h-2 w-2 rotate-45 transition-all duration-200 ${
                          isSelected
                            ? 'scale-110 bg-[#D9381E]'
                            : 'bg-[#C69214]/90 group-hover:scale-110 group-hover:bg-[#E6B85C]'
                        }`}
                      />
                    </div>

                    {/* Proportional Vertical Elevation Stem */}
                    <div
                      style={{ height: `${stemHeightPx}px` }}
                      className={`mt-1 w-[1.5px] transition-all duration-300 ${
                        isSelected
                          ? 'bg-gradient-to-t from-[#C69214] to-[#D9381E]'
                          : 'bg-white/25 group-hover:bg-[#E6B85C]/80'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Horizon Baseline + Subtle Altitude Scale Ticks */}
            <div className="relative mt-0">
              <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#C69214]/50 to-transparent" />
              <div className="mt-2 flex items-center justify-between px-2 text-xs font-medium text-slate-400/80 tabular-nums">
                <span>4,500m</span>
                <span className="tracking-[0.16em] text-slate-400/60">
                  {locale === 'ja' ? '標高スペクトル · HIMALAYAN ALTIMETER' : 'HIMALAYAN ALTIMETER SPECTRUM'}
                </span>
                <span>5,545m</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
