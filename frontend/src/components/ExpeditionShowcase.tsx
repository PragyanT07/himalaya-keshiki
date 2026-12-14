import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  LayoutGrid,
  Presentation,
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { fetchExpeditions, resolveMediaUrl } from '../services/api';
import { EditableImageSlot } from './EditableImageSlot';
import { PhotoPlaceholderFrame } from './PhotoPlaceholderFrame';
import type { DifficultyGrade, ElevationPoint, Expedition } from '../types/api';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { fromPrice } from '../utils/pricing';
import { resolveEffectiveRegion, type ShowcaseRegionKey } from '../utils/region';

const KANJI_NUMBERS = ['一', '二', '三', '四', '五', '六'];

const REGION_BADGE_LABELS: Record<ShowcaseRegionKey, string> = {
  everest: 'KHUMBU',
  annapurna: 'ANNAPURNA',
  langtang: 'LANGTANG',
  manaslu: 'MANASLU & MUSTANG',
  kanchenjunga: 'KANCHENJUNGA',
  dhaulagiri: 'DHAULAGIRI',
  tours: 'TOURS & FLIGHTS',
};

const BASE_REGION_TABS: { id: ShowcaseRegionKey; label: { ja: string; en: string } }[] = [
  { id: 'everest', label: { ja: 'エベレスト / クンブ', en: 'Everest / Khumbu' } },
  { id: 'annapurna', label: { ja: 'アンナプルナ', en: 'Annapurna' } },
  { id: 'langtang', label: { ja: 'ランタン', en: 'Langtang' } },
  { id: 'manaslu', label: { ja: 'マナスル & ムスタン', en: 'Manaslu & Mustang' } },
  { id: 'kanchenjunga', label: { ja: 'カンチェンジュンガ', en: 'Kanchenjunga' } },
  { id: 'dhaulagiri', label: { ja: 'ダウラギリ / ドルポ', en: 'Dhaulagiri & Dolpo' } },
  { id: 'tours', label: { ja: '遊覧飛行・文化ツアー', en: 'Tours & Flights' } },
];

const GRADE_OPTIONS: { value: 'all' | DifficultyGrade; label: { ja: string; en: string } }[] = [
  { value: 'all', label: { ja: '全グレード', en: 'All Grades' } },
  { value: 'II', label: { ja: 'Grade II (初〜中級)', en: 'Grade II (Moderate)' } },
  { value: 'IV', label: { ja: 'Grade IV (高所縦走)', en: 'Grade IV (Alpine Pass)' } },
  { value: 'IV+', label: { ja: 'Grade IV+ (氷河・難関)', en: 'Grade IV+ (Technical)' } },
];

const ALT_OPTIONS: { value: 'all' | '5000+' | '<5000'; label: { ja: string; en: string } }[] = [
  { value: 'all', label: { ja: '全標高', en: 'All Altitudes' } },
  { value: '5000+', label: { ja: '5,000m以上', en: '5,000m & Above' } },
  { value: '<5000', label: { ja: '5,000m未満', en: 'Under 5,000m' } },
];

const MiniElevationSilhouette: React.FC<{ points: ElevationPoint[] }> = ({ points }) => {
  if (points.length < 2) return null;
  const minAlt = Math.min(...points.map((p) => p.altitudeM));
  const maxAlt = Math.max(...points.map((p) => p.altitudeM));
  const range = Math.max(1, maxAlt - minAlt);
  const w = 80;
  const h = 28;

  const coords = points.map((p, idx) => {
    const x = (idx / (points.length - 1)) * w;
    const y = h - 4 - ((p.altitudeM - minAlt) / range) * (h - 9);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const peakIdx = points.findIndex((p) => p.altitudeM === maxAlt);
  const peakX = peakIdx >= 0 ? (peakIdx / (points.length - 1)) * w : w / 2;
  const peakY = h - 4 - ((maxAlt - minAlt) / range) * (h - 9);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-7 w-20 shrink-0 overflow-visible" aria-hidden="true">
      <polyline
        fill="none"
        stroke="#C69214"
        strokeOpacity="0.7"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords.join(' ')}
      />
      <circle cx={peakX} cy={peakY} r="2.8" fill="#D9381E" />
    </svg>
  );
};

export const ExpeditionShowcase: React.FC = () => {
  const { locale, t, lt, formatPrice } = useLocale();
  const [expeditions, setExpeditions] = useState<Expedition[]>([]);
  const [regionFilter, setRegionFilter] = useState<'all' | ShowcaseRegionKey>('all');
  const [gradeFilter, setGradeFilter] = useState<'all' | DifficultyGrade>('all');
  const [altFilter, setAltFilter] = useState<'all' | '5000+' | '<5000'>('all');
  const [openFilter, setOpenFilter] = useState<'grade' | 'altitude' | null>(null);
  const [viewMode, setViewMode] = useState<'presentation' | 'grid'>('presentation');
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  const filterBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchExpeditions().then(setExpeditions);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenFilter(null);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (filterBarRef.current && !filterBarRef.current.contains(e.target as Node)) {
        setOpenFilter(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  const regionTabs = useMemo(() => {
    const countLabel = String(expeditions.length).padStart(2, '0');
    const allTab: { id: 'all' | ShowcaseRegionKey; label: { ja: string; en: string } } = {
      id: 'all',
      label: { ja: `全ルート [${countLabel}]`, en: `All Routes [${countLabel}]` },
    };
    if (expeditions.length === 0) {
      return [allTab, ...BASE_REGION_TABS.slice(0, 4)];
    }
    const present = new Set(expeditions.map((e) => resolveEffectiveRegion(e)));
    return [allTab, ...BASE_REGION_TABS.filter((t) => present.has(t.id))];
  }, [expeditions]);

  const filtered = useMemo(() => {
    return expeditions.filter((exp) => {
      if (regionFilter !== 'all' && resolveEffectiveRegion(exp) !== regionFilter) return false;
      if (gradeFilter !== 'all' && exp.grade !== gradeFilter) return false;
      if (altFilter === '5000+' && exp.maxAltitudeM < 5000) return false;
      if (altFilter === '<5000' && exp.maxAltitudeM >= 5000) return false;
      return true;
    });
  }, [expeditions, regionFilter, gradeFilter, altFilter]);

  useEffect(() => {
    setActiveSlideIndex(0);
  }, [regionFilter, gradeFilter, altFilter]);

  const safeIndex = Math.min(activeSlideIndex, Math.max(0, filtered.length - 1));
  const activeExp = filtered[safeIndex];

  const goPrev = () => {
    if (filtered.length <= 1) return;
    setActiveSlideIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
  };

  const goNext = () => {
    if (filtered.length <= 1) return;
    setActiveSlideIndex((prev) => (prev + 1) % filtered.length);
  };

  const activeGradeLabel =
    GRADE_OPTIONS.find((g) => g.value === gradeFilter)?.label ?? GRADE_OPTIONS[0].label;
  const activeAltLabel =
    ALT_OPTIONS.find((a) => a.value === altFilter)?.label ?? ALT_OPTIONS[0].label;

  return (
    <section id="expeditions" className="bg-[#F8FAFC] py-20 text-[#0F1B2E]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        {/* Editorial Heading */}
        <div className="border-b border-slate-200/80 pb-6">
          <div className="text-xs font-medium tracking-[0.2em] text-[#D9381E]">
            {t('showcaseEyebrow')}
          </div>
          <h2
            className={`mt-2 text-[#0F1B2E] ${
              locale === 'ja' ? 'font-mincho font-semibold' : 'font-serif font-medium'
            }`}
            style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)' }}
          >
            {t('showcaseTitle')}
          </h2>
          <p className="mt-2 max-w-2xl text-base leading-[1.65] text-slate-600">
            {t('showcaseSubtitle')}
          </p>
        </div>

        {/* Modern Filter Ribbon: Region Pill Tabs (Left) + Custom Popover Filters (Right) */}
        <div
          ref={filterBarRef}
          className="mt-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center"
        >
          {/* Left: Region Pill Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white p-1.5 shadow-sm">
            {regionTabs.map((tab) => {
              const isSelected = regionFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRegionFilter(tab.id)}
                  className={`relative rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
                    isSelected ? 'text-white' : 'text-slate-600 hover:text-[#0F1B2E]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="showcase-region-pill"
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                      className="absolute inset-0 rounded-md bg-[#0F1B2E]"
                    />
                  )}
                  <span className="relative z-10 text-[13px]">{lt(tab.label)}</span>
                </button>
              );
            })}
          </div>

          {/* Right: Two Custom Popover Filter Buttons (zero native <select>) */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Difficulty Grade Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenFilter(openFilter === 'grade' ? null : 'grade')}
                aria-expanded={openFilter === 'grade'}
                className="flex items-center gap-2.5 rounded-md border border-slate-200/90 bg-white px-3.5 py-2.5 text-[13px] font-medium text-[#0F1B2E] shadow-sm transition-colors hover:border-slate-300"
              >
                <span className="text-slate-400">
                  {locale === 'ja' ? '難易度:' : 'Difficulty:'}
                </span>
                <span className="font-semibold">{lt(activeGradeLabel)}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-slate-500 transition-transform ${
                    openFilter === 'grade' ? 'rotate-180 text-[#D9381E]' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {openFilter === 'grade' && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full z-30 mt-2 min-w-[210px] rounded-md border border-slate-200/90 bg-white p-1.5 shadow-lg"
                  >
                    {GRADE_OPTIONS.map((opt) => {
                      const selected = opt.value === gradeFilter;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setGradeFilter(opt.value);
                            setOpenFilter(null);
                          }}
                          className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-[13px] transition-colors ${
                            selected
                              ? 'bg-slate-100 font-semibold text-[#0F1B2E]'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span>{lt(opt.label)}</span>
                          {selected && <Check className="h-3.5 w-3.5 text-[#D9381E]" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Max Altitude Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenFilter(openFilter === 'altitude' ? null : 'altitude')}
                aria-expanded={openFilter === 'altitude'}
                className="flex items-center gap-2.5 rounded-md border border-slate-200/90 bg-white px-3.5 py-2.5 text-[13px] font-medium text-[#0F1B2E] shadow-sm transition-colors hover:border-slate-300"
              >
                <span className="text-slate-400">
                  {locale === 'ja' ? '標高:' : 'Max Altitude:'}
                </span>
                <span className="font-semibold">{lt(activeAltLabel)}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-slate-500 transition-transform ${
                    openFilter === 'altitude' ? 'rotate-180 text-[#D9381E]' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {openFilter === 'altitude' && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full z-30 mt-2 min-w-[190px] rounded-md border border-slate-200/90 bg-white p-1.5 shadow-lg"
                  >
                    {ALT_OPTIONS.map((opt) => {
                      const selected = opt.value === altFilter;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setAltFilter(opt.value);
                            setOpenFilter(null);
                          }}
                          className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-[13px] transition-colors ${
                            selected
                              ? 'bg-slate-100 font-semibold text-[#0F1B2E]'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span>{lt(opt.label)}</span>
                          {selected && <Check className="h-3.5 w-3.5 text-[#D9381E]" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Empty Catalog / Empty Filter State */}
        {expeditions.length === 0 ? (
          <div className="mt-10 rounded-lg border border-slate-200/90 bg-white p-12 text-center shadow-[0_4px_20px_rgba(15,27,46,0.04)]">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D9381E]">
              {locale === 'ja' ? '2027年 遠征アーカイブ' : '2027 EXPEDITION ARCHIVE'}
            </div>
            <h3
              className={`mt-2 text-2xl font-medium text-[#0F1B2E] sm:text-3xl ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
            >
              {locale === 'ja'
                ? '2027年 ヒマラヤ遠征記録 — 準備中'
                : '2027 Himalayan Dossiers — Preparing Field Ledgers'}
            </h3>
            <p className="mx-auto mt-2.5 max-w-xl text-base leading-relaxed text-slate-600">
              {locale === 'ja'
                ? '各地のトレッキング・ジープ・遊覧飛行ドシエを現在登録準備中です。近日中に公開いたします。'
                : 'Our 2027 Himalayan trekking, overland, and scenic flight dossiers are currently being prepared for publication.'}
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 rounded-lg border border-slate-200 bg-white p-12 text-center shadow-sm">
            <p className="text-base text-slate-600">
              {locale === 'ja'
                ? '条件に一致する遠征ルートが見つかりませんでした。'
                : 'No expeditions match the selected filters.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setRegionFilter('all');
                setGradeFilter('all');
                setAltFilter('all');
              }}
              className="mt-4 rounded-md bg-[#0F1B2E] px-4 py-2 text-sm font-medium text-white hover:bg-[#D9381E]"
            >
              {locale === 'ja' ? 'フィルターをリセット' : 'Reset Filters'}
            </button>
          </div>
        ) : viewMode === 'presentation' && activeExp ? (
          /* Primary View: Interactive Curated Expedition Presentation Stage */
          <div
            className="mt-8 outline-none"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                goNext();
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                goPrev();
              }
            }}
          >
            <div className="overflow-hidden rounded-lg border border-slate-200/85 bg-white shadow-[0_16px_48px_rgba(15,27,46,0.07)]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeExp.id}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -18 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                  className="grid grid-cols-1 lg:grid-cols-12"
                >
                  {/* Left: High-Resolution Expedition Photography */}
                  <EditableImageSlot
                    label={`Expedition Cover · ${lt(activeExp.title)}`}
                    targetType="expedition_hero"
                    targetId={activeExp.slug}
                    slotKind="hero"
                    currentUrl={activeExp.heroImage}
                    badgePosition="bottom-right"
                    className="lg:col-span-7"
                    onUpdated={() => {
                      fetchExpeditions().then(setExpeditions);
                    }}
                  >
                    <div className="group relative h-full min-h-[340px] overflow-hidden bg-[#0F1B2E] sm:min-h-[440px]">
                      {isCustomPhotoUrl(activeExp.heroImage) ? (
                        <img
                          src={resolveMediaUrl(activeExp.heroImage)}
                          alt={lt(activeExp.title)}
                          onError={handleImageError}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <PhotoPlaceholderFrame title={lt(activeExp.title)} />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B1322]/80 via-transparent to-[#0B1322]/20" />

                    {/* Top-Left Ordinal & Region Badge */}
                    <div className="absolute left-4 top-4 rounded-md bg-[#0B1322]/80 px-3 py-1.5 text-[13px] font-medium text-white backdrop-blur-md">
                      <span className="font-mincho text-[#E6B85C] tabular-nums">
                        {String(safeIndex + 1).padStart(2, '0')}
                      </span>
                      <span className="mx-1.5 text-white/40">·</span>
                      <span>{REGION_BADGE_LABELS[resolveEffectiveRegion(activeExp)]}</span>
                    </div>

                    {/* Top-Right Difficulty Grade Badge */}
                    <div className="absolute right-4 top-4 rounded-md bg-white/95 px-3 py-1.5 text-[13px] font-semibold text-[#0F1B2E] backdrop-blur-sm">
                      Grade {activeExp.grade}
                    </div>

                    {/* Bottom-Left GPS Coordinates */}
                    <div className="absolute bottom-4 left-4 text-[13px] font-medium tracking-wide text-white/90">
                      {activeExp.gpsCoordinates}
                    </div>

                    {/* Bottom-Right Slide Counter */}
                    <div className="absolute bottom-4 right-4 rounded-md bg-[#0B1322]/80 px-2.5 py-1 text-[13px] font-medium text-white backdrop-blur-md tabular-nums">
                      {String(safeIndex + 1).padStart(2, '0')} /{' '}
                      {String(filtered.length).padStart(2, '0')}
                    </div>
                  </div>
                  </EditableImageSlot>

                  {/* Right: Editorial Dossier Slide Content */}
                  <div className="flex flex-col justify-between bg-white p-7 sm:p-9 lg:col-span-5">
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="rounded-md bg-[#F4EFE6] px-2.5 py-1 text-[13px] font-medium text-[#8A6218]">
                          {lt(activeExp.kigoBadge)}
                        </span>
                        <MiniElevationSilhouette points={activeExp.elevationProfile} />
                      </div>

                      <h3
                        className={`mt-4 text-3xl font-semibold leading-[1.15] text-[#0F1B2E] sm:text-4xl ${
                          locale === 'ja' ? 'font-mincho' : 'font-serif'
                        }`}
                      >
                        {lt(activeExp.title)}
                      </h3>

                      <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-slate-600">
                        {lt(activeExp.overview)}
                      </p>
                    </div>

                    <div className="mt-6">
                      {/* Clean 3-Column Spec Row */}
                      <div className="grid grid-cols-3 gap-3 border-y border-slate-100 py-4">
                        <div>
                          <div className="text-[13px] font-medium text-slate-400">
                            {locale === 'ja' ? '最高標高' : 'Max Altitude'}
                          </div>
                          <div className="mt-0.5 text-sm font-semibold text-[#0F1B2E] tabular-nums">
                            {activeExp.maxAltitudeM.toLocaleString()}m
                          </div>
                        </div>
                        <div>
                          <div className="text-[13px] font-medium text-slate-400">
                            {locale === 'ja' ? '日数' : 'Duration'}
                          </div>
                          <div className="mt-0.5 text-sm font-semibold text-[#0F1B2E] tabular-nums">
                            {activeExp.durationDays} {locale === 'ja' ? '日間' : 'Days'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[13px] font-medium text-slate-400">
                            {locale === 'ja' ? '適期' : 'Best Window'}
                          </div>
                          <div className="mt-0.5 text-sm font-semibold text-[#0F1B2E]">
                            {lt(activeExp.bestWindows)}
                          </div>
                        </div>
                      </div>

                      {/* Transparent Pricing + Vermilion CTA */}
                      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="text-[13px] text-slate-500">{t('labelFrom')}</div>
                          <div className="text-xl font-semibold text-[#0F1B2E] tabular-nums">
                            {locale === 'ja' ? '' : 'From '}
                            {formatPrice(
                              fromPrice(activeExp).usd,
                              fromPrice(activeExp).jpy,
                            )}
                          </div>
                        </div>

                        <Link
                          to={`/trek/${activeExp.slug}`}
                          className="inline-flex items-center gap-2 rounded-md bg-[#D9381E] px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(217,56,30,0.22)] transition-colors hover:bg-[#B91C1C]"
                        >
                          <span>{locale === 'ja' ? '詳細を見る' : 'Explore Dossier'}</span>
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Presentation Navigation Controls Directly Below Stage */}
            <div className="mt-5 flex flex-col items-stretch justify-between gap-4 lg:flex-row lg:items-center">
              {/* Left: Previous / Next Expedition Buttons */}
              <div className="flex shrink-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={filtered.length <= 1}
                  className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-[#0F1B2E] transition-colors hover:bg-[#0F1B2E] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{locale === 'ja' ? '前へ' : 'Previous'}</span>
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={filtered.length <= 1}
                  className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-[#0F1B2E] transition-colors hover:bg-[#0F1B2E] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>{locale === 'ja' ? '次の遠征' : 'Next Expedition'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Center: Interactive Thumbnail & Title Filmstrip */}
              <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-2.5 overflow-x-auto py-1">
                {filtered.map((exp, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => setActiveSlideIndex(idx)}
                      className={`relative flex shrink-0 items-center gap-2.5 rounded-md border px-2.5 py-2 text-left transition-colors ${
                        isActive
                          ? 'border-slate-300 bg-white shadow-sm'
                          : 'border-slate-200/70 bg-white/70 opacity-75 hover:opacity-100'
                      }`}
                    >
                      {isCustomPhotoUrl(exp.heroImage) ? (
                        <img
                          src={resolveMediaUrl(exp.heroImage)}
                          alt={lt(exp.title)}
                          onError={handleImageError}
                          className="h-9 w-12 shrink-0 rounded object-cover"
                        />
                      ) : (
                        <div className="h-9 w-12 shrink-0 overflow-hidden rounded border border-slate-200">
                          <PhotoPlaceholderFrame compact />
                        </div>
                      )}
                      <div className="min-w-0 max-w-[140px]">
                        <div className="text-[12px] font-semibold text-[#9A6B16] tabular-nums">
                          {String(idx + 1).padStart(2, '0')} · {exp.maxAltitudeM.toLocaleString()}m
                        </div>
                        <div className="truncate text-[13px] font-medium text-[#0F1B2E]">
                          {lt(exp.title)}
                        </div>
                      </div>
                      {isActive && (
                        <motion.span
                          layoutId="showcase-presentation-pill"
                          transition={{ type: 'spring', stiffness: 340, damping: 30 }}
                          className="absolute inset-x-1 bottom-0 h-[2.5px] rounded-full bg-[#D9381E]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Right: Toggle to Grid View */}
              <div className="flex shrink-0 justify-end">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-[#0F1B2E]"
                >
                  <LayoutGrid className="h-4 w-4 text-[#D9381E]" />
                  <span>
                    {locale === 'ja'
                      ? `全${filtered.length}ルート一覧`
                      : `View All ${filtered.length} Grid`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Optional Expanded Grid View */
          <div className="mt-8">
            <div className="mb-5 flex justify-end">
              <button
                type="button"
                onClick={() => setViewMode('presentation')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-medium text-[#0F1B2E] shadow-sm transition-colors hover:bg-[#0F1B2E] hover:text-white"
              >
                <Presentation className="h-4 w-4 text-[#D9381E]" />
                <span>
                  {locale === 'ja' ? 'プレゼンテーション表示へ' : 'Presentation View'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-7 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((exp, idx) => (
                <article
                  key={exp.id}
                  className="group flex flex-col overflow-hidden rounded-lg border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,27,46,0.05)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(15,27,46,0.10)]"
                >
                  {/* Image Stage (h-60) */}
                  <div className="relative h-60 overflow-hidden bg-[#0F1B2E]">
                    {isCustomPhotoUrl(exp.heroImage) ? (
                      <img
                        src={resolveMediaUrl(exp.heroImage)}
                        alt={lt(exp.title)}
                        onError={handleImageError}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <PhotoPlaceholderFrame title={lt(exp.title)} />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B1322]/75 via-transparent to-transparent" />

                    {/* Top-Left Japanese Numeral & Region Badge */}
                    <div className="absolute left-3.5 top-3.5 rounded-md bg-[#0B1322]/80 px-2.5 py-1 text-[13px] font-medium text-white backdrop-blur-md">
                      <span className="font-mincho text-[#E6B85C]">
                        {KANJI_NUMBERS[idx] ?? idx + 1}
                      </span>
                      <span className="mx-1.5 text-white/40">·</span>
                      <span>{REGION_BADGE_LABELS[resolveEffectiveRegion(exp)]}</span>
                    </div>

                    {/* Top-Right Grade Badge */}
                    <div className="absolute right-3.5 top-3.5 rounded-md bg-white/90 px-2.5 py-1 text-[13px] font-semibold text-[#0F1B2E] backdrop-blur-sm">
                      Grade {exp.grade}
                    </div>

                    {/* Bottom-Left Subtle GPS Coordinates */}
                    <div className="absolute bottom-3 left-3.5 text-[13px] font-medium tracking-wide text-white/90">
                      {exp.gpsCoordinates}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="rounded-md bg-[#F4EFE6] px-2.5 py-1 text-[13px] font-medium text-[#8A6218]">
                          {lt(exp.kigoBadge)}
                        </span>
                        <MiniElevationSilhouette points={exp.elevationProfile} />
                      </div>

                      <h3
                        className={`mt-3.5 text-2xl font-semibold leading-snug text-[#0F1B2E] transition-colors group-hover:text-[#D9381E] ${
                          locale === 'ja' ? 'font-mincho' : 'font-serif'
                        }`}
                      >
                        {lt(exp.title)}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-slate-600">
                        {lt(exp.subtitle)}
                      </p>
                    </div>

                    <div>
                      <div className="my-4 grid grid-cols-3 gap-2 border-y border-slate-100 py-3">
                        <div>
                          <div className="text-[13px] font-medium text-slate-400">
                            {locale === 'ja' ? '最高標高' : 'Max Altitude'}
                          </div>
                          <div className="mt-0.5 text-[15px] font-semibold text-[#0F1B2E] tabular-nums">
                            {exp.maxAltitudeM.toLocaleString()}m
                          </div>
                        </div>
                        <div>
                          <div className="text-[13px] font-medium text-slate-400">
                            {locale === 'ja' ? '日数' : 'Duration'}
                          </div>
                          <div className="mt-0.5 text-[15px] font-semibold text-[#0F1B2E] tabular-nums">
                            {exp.durationDays} {locale === 'ja' ? '日間' : 'Days'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[13px] font-medium text-slate-400">
                            {locale === 'ja' ? '適期' : 'Best Window'}
                          </div>
                          <div className="mt-0.5 text-[14px] font-semibold text-[#0F1B2E]">
                            {lt(exp.bestWindows)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-[13px] text-slate-500">{t('labelFrom')}</div>
                          <div className="text-lg font-semibold text-[#0F1B2E] tabular-nums">
                            {locale === 'ja' ? '' : 'From '}
                            {formatPrice(fromPrice(exp).usd, fromPrice(exp).jpy)}
                          </div>
                        </div>

                        <Link
                          to={`/trek/${exp.slug}`}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#0F1B2E] px-4 py-2.5 text-[13px] font-medium text-white transition-colors group-hover:bg-[#D9381E]"
                        >
                          <span>{locale === 'ja' ? '詳細を見る' : 'Explore Dossier'}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
