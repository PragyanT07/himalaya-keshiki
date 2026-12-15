import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  MessageCircle,
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { fetchExpeditions, resolveMediaUrl } from '../services/api';
import { EditableImageSlot } from './EditableImageSlot';
import { PhotoPlaceholderFrame } from './PhotoPlaceholderFrame';
import type { Expedition } from '../types/api';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { fromPrice } from '../utils/pricing';
import { isTourExpedition } from '../utils/region';

interface RouteIndexItem {
  slug: string;
  label: string;
  altitudeM: number;
  altitudeLabel: string;
}

const FALLBACK_ROUTE_INDEX: RouteIndexItem[] = [
  { slug: 'mardi-himal-ridge-machhapuchhre', label: 'Mardi Himal', altitudeM: 4500, altitudeLabel: '4,500m' },
  { slug: 'langtang-valley-tserko-ri', label: 'Tserko Ri', altitudeM: 4984, altitudeLabel: '4,984m' },
  { slug: 'manaslu-circuit-larkya-la', label: 'Larkya La', altitudeM: 5106, altitudeLabel: '5,106m' },
  { slug: 'annapurna-circuit-thorong-la', label: 'Thorong La', altitudeM: 5416, altitudeLabel: '5,416m' },
  { slug: 'gokyo-lakes-cho-la-pass', label: 'Cho La', altitudeM: 5420, altitudeLabel: '5,420m' },
  { slug: 'everest-base-camp-kala-patthar', label: 'Kala Patthar', altitudeM: 5545, altitudeLabel: '5,545m' },
];

function shortPeakLabel(exp: Expedition, locale: 'ja' | 'en'): string {
  const raw = locale === 'ja' ? exp.title.ja : exp.title.en;
  const cleaned = raw
    .replace(/\s*(Trekking|Trek|Circuit|Expedition|Approach|with\s+.*|via\s+.*)$/i, '')
    .trim();
  if (cleaned.length <= 22) return cleaned || raw;
  return `${cleaned.slice(0, 20).trim()}…`;
}

export const HeroSkyline: React.FC<{ sectionData?: Record<string, unknown> }> = ({
  sectionData,
}) => {
  const { locale, lt, formatPrice } = useLocale();
  const cmsStr = (key: string, fallback: string) =>
    typeof sectionData?.[key] === 'string' && (sectionData[key] as string).trim()
      ? (sectionData[key] as string)
      : fallback;
  const heroRef = useRef<HTMLElement>(null);

  const [expeditions, setExpeditions] = useState<Expedition[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('everest-base-camp-kala-patthar');

  useEffect(() => {
    fetchExpeditions().then((list) => {
      setExpeditions(list);
      if (list.length > 0) {
        setSelectedSlug((prev) =>
          list.some((e) => e.slug === prev) ? prev : list[0].slug,
        );
      }
    });
  }, []);

  const altimeterItems: RouteIndexItem[] = React.useMemo(() => {
    const treksOnly = expeditions.filter((e) => !isTourExpedition(e) && e.maxAltitudeM > 0);
    const pool = treksOnly.length > 0 ? treksOnly : expeditions.filter((e) => e.maxAltitudeM > 0);
    if (pool.length === 0) return FALLBACK_ROUTE_INDEX;

    const sorted = [...pool].sort((a, b) => a.maxAltitudeM - b.maxAltitudeM);
    const picked: Expedition[] = [];
    if (sorted.length <= 6) {
      picked.push(...sorted);
    } else {
      for (let i = 0; i < 6; i++) {
        const idx = Math.round((i / 5) * (sorted.length - 1));
        const candidate = sorted[idx];
        if (candidate && !picked.some((p) => p.slug === candidate.slug)) {
          picked.push(candidate);
        }
      }
    }

    return picked.map((exp) => ({
      slug: exp.slug,
      label: shortPeakLabel(exp, locale),
      altitudeM: exp.maxAltitudeM,
      altitudeLabel: `${exp.maxAltitudeM.toLocaleString()}m`,
    }));
  }, [expeditions, locale]);

  const minAlt = Math.min(...altimeterItems.map((i) => i.altitudeM));
  const maxAlt = Math.max(...altimeterItems.map((i) => i.altitudeM));
  const altRange = Math.max(1, maxAlt - minAlt);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);

  const activeTrek =
    expeditions.find((e) => e.slug === selectedSlug) ?? expeditions[0];

  const backdropUrl =
    activeTrek && isCustomPhotoUrl(activeTrek.heroImage) ? activeTrek.heroImage : '';

  return (
    <section
      ref={heroRef}
      className="relative flex min-h-[calc(100svh-104px)] flex-col justify-between overflow-hidden bg-[#0A1222] pt-6 pb-6 sm:pt-8 sm:pb-8"
    >
      {/* Luminous Golden-Hour Himalayan Snow-Peak Backdrop (or calm Urushi gradient if no custom photo) */}
      <motion.div style={{ y: bgY }} className="pointer-events-none absolute inset-0">
        {backdropUrl ? (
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
        ) : (
          <div className="h-full w-full bg-[radial-gradient(ellipse_at_top_right,_rgba(30,58,108,0.45),_transparent_55%),linear-gradient(135deg,#080D18_0%,#0F1B30_55%,#090E19_100%)]" />
        )}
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
        {/* Left: Simple Active Expedition Keywords & Title */}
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

          <div className="w-full max-w-2xl">
            <AnimatePresence mode="wait">
              {activeTrek ? (
                <motion.div
                  key={activeTrek.slug}
                  initial={{ opacity: 0.45, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0.45, y: -6 }}
                  transition={{ duration: 0.24, ease: 'easeOut' }}
                >
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E6B85C] tabular-nums">
                    {activeTrek.region.replace(/-/g, ' ')} · {activeTrek.maxAltitudeM.toLocaleString()}M ·{' '}
                    {activeTrek.durationDays} {locale === 'ja' ? '日間' : 'DAYS'}
                  </div>

                  <h1
                    className={`mt-3 font-bold leading-[1.1] tracking-tight text-[#F8FAFC] ${
                      locale === 'ja' ? 'font-mincho' : 'font-sans'
                    }`}
                    style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.9rem)' }}
                  >
                    {lt(activeTrek.title)}
                  </h1>

                  <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-100/90 sm:text-lg">
                    {lt(activeTrek.subtitle)}
                  </p>
                </motion.div>
              ) : (
                <motion.div key="hero-empty">
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E6B85C]">
                    {locale === 'ja' ? 'ヒマラヤ景色' : 'HIMALAYA KESHIKI'}
                  </div>
                  <h1
                    className={`mt-3 font-bold leading-[1.1] tracking-tight text-[#F8FAFC] ${
                      locale === 'ja' ? 'font-mincho' : 'font-sans'
                    }`}
                    style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.9rem)' }}
                  >
                    {locale === 'ja' ? 'ヒマラヤ遠征案内' : 'Himalayan Expeditions'}
                  </h1>
                </motion.div>
              )}
            </AnimatePresence>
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
                  {isCustomPhotoUrl(activeTrek.heroImage) ? (
                    <img
                      src={resolveMediaUrl(activeTrek.heroImage)}
                      alt={activeTrek ? lt(activeTrek.title) : 'Himalaya Keshiki'}
                      onError={handleImageError}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <PhotoPlaceholderFrame title={lt(activeTrek.title)} />
                  )}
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

                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                  <Link
                    to={`/trek/${activeTrek.slug}`}
                    className="flex flex-1 items-center justify-between rounded-md bg-[#D9381E] px-4 py-3 text-sm font-semibold text-[#F8FAFC] shadow-[0_8px_20px_rgba(217,56,30,0.28)] transition-colors hover:bg-[#B91C1C]"
                  >
                    <span>{locale === 'ja' ? '遠征を見る' : 'Explore Expedition'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>

                  <a
                    href="https://wa.me/9779851184920"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-[#16A34A] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#15803D]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>WhatsApp</span>
                  </a>
                </div>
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
            {/* Vertical Elevation Stems */}
            <div className="relative flex h-[152px] items-end justify-between px-6 sm:px-10">
              {altimeterItems.map((item) => {
                const isSelected = item.slug === (activeTrek?.slug ?? selectedSlug);
                const stemHeightPx = Math.round(
                  44 + ((item.altitudeM - minAlt) / altRange) * (96 - 44),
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
                <span>{minAlt.toLocaleString()}m</span>
                <span className="tracking-[0.16em] text-slate-400/60">
                  {locale === 'ja' ? '標高スペクトル · HIMALAYAN ALTIMETER' : 'HIMALAYAN ALTIMETER SPECTRUM'}
                </span>
                <span>{maxAlt.toLocaleString()}m</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
