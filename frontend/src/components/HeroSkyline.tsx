import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Camera,
  Compass,
  MessageCircle,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useCurator } from '../context/CuratorContext';
import { useLocale } from '../context/LocaleContext';
import { fetchExpeditions, resolveMediaUrl } from '../services/api';
import { EditableImageSlot } from './EditableImageSlot';
import { EditableTextSlot } from './EditableTextSlot';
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

const DEFAULT_HERO_BG =
  'https://images.unsplash.com/photo-1516302752625-fcc3c50ae61f?auto=format&fit=crop&w=2200&q=90';

export const HeroSkyline: React.FC<{ sectionData?: Record<string, unknown> }> = ({
  sectionData,
}) => {
  const { locale, lt, formatPrice, t } = useLocale();
  const { isAuthenticated, photoEditMode, openSlotEditor } = useCurator();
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

  const customSectionHero =
    typeof sectionData?.imageUrl === 'string' && sectionData.imageUrl.trim()
      ? sectionData.imageUrl.trim()
      : '';
  const [heroOverrideUrl, setHeroOverrideUrl] = useState<string>('');

  const backdropUrl =
    heroOverrideUrl ||
    customSectionHero ||
    (activeTrek && isCustomPhotoUrl(activeTrek.heroImage) ? activeTrek.heroImage : '') ||
    DEFAULT_HERO_BG;

  return (
    <section
      ref={heroRef}
      className="relative flex min-h-[calc(100svh-73px)] flex-col justify-between overflow-hidden bg-[#0A1222] pt-6 pb-6 sm:pt-8 sm:pb-8"
    >
      {isAuthenticated && photoEditMode && (
        <button
          type="button"
          onClick={() =>
            openSlotEditor({
              label: 'Hero Background Panorama',
              targetType: 'site_section',
              targetId: 'hero',
              fieldKey: 'imageUrl',
              slotKind: 'hero',
              currentUrl: backdropUrl,
              onUpdated: (res) => {
                const next = (res.data as Record<string, unknown> | undefined)?.imageUrl;
                if (typeof next === 'string') setHeroOverrideUrl(next);
              },
            })
          }
          className="absolute right-4 top-4 z-40 inline-flex items-center gap-1.5 rounded-lg border border-[#C69214]/70 bg-[#0A1120]/95 px-3 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition-all hover:bg-[#D9381E]"
        >
          <Camera className="h-3.5 w-3.5 text-[#E6B85C]" />
          <span>Change Hero BG Photo</span>
        </button>
      )}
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

            <EditableTextSlot
              label="Hero Headline & Subtitle"
              sectionKey="hero"
              existingData={sectionData}
              fields={[
                { key: 'headlineEnLine1', label: 'Headline Line 1 (EN)', value: cmsStr('headlineEnLine1', 'In Reverence') },
                { key: 'headlineEnLine2', label: 'Headline Line 2 (EN)', value: cmsStr('headlineEnLine2', 'of High Silence.') },
                { key: 'subtitleEn', label: 'Subtitle (EN)', value: cmsStr('subtitleEn', t('heroSubtitle')), multiline: true },
                { key: 'headlineJaLine1', label: 'Headline Line 1 (JA)', value: cmsStr('headlineJaLine1', '神々の座へ、') },
                { key: 'headlineJaLine2', label: 'Headline Line 2 (JA)', value: cmsStr('headlineJaLine2', '静謐なる歩みを。') },
                { key: 'subtitleJa', label: 'Subtitle (JA)', value: cmsStr('subtitleJa', t('heroSubtitle')), multiline: true },
              ]}
            >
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
            </EditableTextSlot>

            {/* Editorial Action Strip */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() =>
                  document.getElementById('expeditions')?.scrollIntoView({ behavior: 'smooth' })
                }
                className="inline-flex items-center gap-2.5 rounded-md bg-[#D9381E] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(217,56,30,0.34)] transition-all hover:bg-[#B91C1C]"
              >
                <span>
                  {locale === 'ja' ? '2027年 遠征ルートを見る' : 'Explore 2027 Expeditions'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <a
                href="https://wa.me/9779851184920"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-white/[0.06] px-5 py-3.5 text-sm font-medium text-slate-100 backdrop-blur-md transition-colors hover:border-[#25D366]/60 hover:bg-white/[0.12]"
              >
                <MessageCircle className="h-4 w-4 text-[#25D366]" />
                <span>
                  {locale === 'ja'
                    ? 'WhatsApp · 24時間シェルパ相談'
                    : 'WhatsApp · 24/7 Sherpa Desk'}
                </span>
              </a>

              {expeditions.length > 0 && (
                <span className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-[#0B1322]/55 px-3.5 py-2 text-xs font-medium text-slate-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#E6B85C]" />
                  {locale === 'ja'
                    ? `厳選 ${expeditions.length} ルート公開中`
                    : `${expeditions.length} Curated Routes`}
                </span>
              )}
            </div>

            <div className="mt-5 flex items-center gap-2 text-[13px] text-slate-200/90">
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
