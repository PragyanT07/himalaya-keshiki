import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import {
  fetchCategories,
  fetchExpeditions,
  fetchRegions,
  fetchSiteContent,
  resolveMediaUrl,
} from '../services/api';
import type { CatalogCategoryRecord, Expedition, RegionMeta } from '../types/api';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { EditableImageSlot } from './EditableImageSlot';
import { PhotoPlaceholderFrame } from './PhotoPlaceholderFrame';

function getRegionTargetHref(slug: string, groupType?: string): { isTourOrActivity: boolean; targetHref: string } {
  const s = slug.toLowerCase();
  if (
    groupType === 'activity-category' ||
    s.includes('tour') ||
    s.includes('flight') ||
    s.includes('jeep') ||
    s.includes('cultural') ||
    s.includes('heritage') ||
    s.includes('activit')
  ) {
    return {
      isTourOrActivity: true,
      targetHref: `/tours-and-activities?category=${encodeURIComponent(slug)}`,
    };
  }
  let regionKey = 'everest';
  if (s.includes('annapurna')) regionKey = 'annapurna';
  else if (s.includes('langtang')) regionKey = 'langtang';
  else if (s.includes('manaslu') || s.includes('mustang') || s.includes('restricted')) regionKey = 'manaslu';
  else if (s.includes('kanchenjunga') || s.includes('makalu')) regionKey = 'kanchenjunga';
  else if (s.includes('dhaulagiri') || s.includes('dolpo')) regionKey = 'dhaulagiri';
  else if (s.includes('everest') || s.includes('khumbu')) regionKey = 'everest';
  return {
    isTourOrActivity: false,
    targetHref: `/treks?region=${encodeURIComponent(regionKey)}`,
  };
}

export const RegionsSlider: React.FC = () => {
  const { locale, t, lt } = useLocale();
  const railRef = useRef<HTMLDivElement>(null);
  const [regions, setRegions] = useState<RegionMeta[]>([]);
  const [categories, setCategories] = useState<CatalogCategoryRecord[]>([]);
  const [expeditions, setExpeditions] = useState<Expedition[]>([]);
  const [regionImages, setRegionImages] = useState<Record<string, string>>({});
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    fetchRegions().then(setRegions);
    fetchCategories().then(setCategories);
    fetchExpeditions().then(setExpeditions);
    fetchSiteContent()
      .then((res) => {
        const imgs = res?.sections?.regions_images?.regionImages;
        if (imgs && typeof imgs === 'object') {
          setRegionImages(imgs as Record<string, string>);
        }
      })
      .catch(() => {});
  }, []);

  const cards =
    categories.length > 0
      ? categories.map((cat) => {
          const fallbackMeta = regions.find(
            (r) => r.id === cat.slug || r.id === cat.slug.split('-')[0],
          );
          const slugPrefix = cat.slug.split('-')[0];
          const matchedExps = expeditions.filter(
            (e) =>
              e.region === cat.slug ||
              e.category === cat.slug ||
              e.slug.includes(slugPrefix),
          );
          const liveHero = matchedExps.find((e) => isCustomPhotoUrl(e.heroImage))?.heroImage;
          const navTarget = getRegionTargetHref(cat.slug, cat.groupType);
          return {
            id: cat.slug,
            name: { ja: cat.nameJa, en: cat.nameEn },
            kanji: fallbackMeta?.kanji ?? cat.nameJa.slice(0, 4),
            altitudeRange:
              cat.subtitleEn || fallbackMeta?.altitudeRange || (cat.groupType === 'activity-category' ? 'Nepal' : 'Himalayas'),
            bestSeason: fallbackMeta?.bestSeason ?? {
              ja: '春・秋 最適',
              en: 'Mar–May / Sep–Nov',
            },
            description: {
              ja: cat.descriptionEn || fallbackMeta?.description.ja || cat.nameJa,
              en: cat.descriptionEn || fallbackMeta?.description.en || cat.nameEn,
            },
            imageUrl: regionImages[cat.slug] || cat.heroImage || liveHero || '',
            matchedExps,
            ...navTarget,
          };
        })
      : regions.map((r) => {
          const matchedExps = expeditions.filter(
            (e) => e.region === r.id || e.slug.includes(r.id.split('-')[0]),
          );
          const navTarget = getRegionTargetHref(r.id);
          return {
            id: r.id,
            name: r.name,
            kanji: r.kanji,
            altitudeRange: r.altitudeRange,
            bestSeason: r.bestSeason,
            description: r.description,
            imageUrl: regionImages[r.id] || r.imageUrl,
            matchedExps,
            ...navTarget,
          };
        });

  const scrollByCard = (dir: 'prev' | 'next') => {
    const nextIdx =
      dir === 'next'
        ? Math.min(Math.max(0, cards.length - 1), activeIndex + 1)
        : Math.max(0, activeIndex - 1);
    setActiveIndex(nextIdx);
    if (railRef.current) {
      const cardWidth = 360;
      railRef.current.scrollTo({
        left: nextIdx * cardWidth,
        behavior: 'smooth',
      });
    }
  };

  return (
    <section
      id="regions-slider"
      className="border-b border-slate-200/70 bg-[#F8FAFC] py-24 text-[#0F1B2E]"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        {/* Header & Architectural Controls */}
        <div className="flex flex-col justify-between gap-6 border-b border-slate-200/80 pb-8 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D9381E]">
              {locale === 'ja'
                ? `ヒマラヤ ${cards.length} 山域`
                : `${
                    (['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE'][cards.length] ?? String(cards.length))
                  } HIMALAYAN CORRIDOR${cards.length === 1 ? '' : 'S'}`}
            </div>
            <h2
              className={`mt-2 font-medium text-[#0F1B2E] ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
              style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)' }}
            >
              {locale === 'ja'
                ? `ネパール ${cards.length} 大トレッキング山域を巡る`
                : `Explore All ${cards.length} Trekking Region${cards.length === 1 ? '' : 's'}`}
            </h2>
            <p className="mt-2 max-w-2xl text-base leading-[1.65] text-slate-600">{t('regionsSubtitle')}</p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {String(activeIndex + 1).padStart(2, '0')} /{' '}
              {String(cards.length || 9).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => scrollByCard('prev')}
              aria-label="Previous region"
              className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-[#0F1B2E] transition-colors hover:bg-[#0F1B2E] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByCard('next')}
              aria-label="Next region"
              className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-[#0F1B2E] transition-colors hover:bg-[#0F1B2E] hover:text-white"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Horizontal Snap Carousel */}
        <div
          ref={railRef}
          className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4"
        >
          {cards.map((region, idx) => {
            const imgUrl = regionImages[region.id] || region.imageUrl;
            return (
            <article
              key={region.id}
              onMouseEnter={() => setActiveIndex(idx)}
              className="group flex w-[300px] shrink-0 snap-start flex-col overflow-hidden rounded-lg border border-slate-200/85 bg-white shadow-[0_4px_20px_rgba(15,27,46,0.05)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(15,27,46,0.10)] sm:w-[340px]"
            >
              <EditableImageSlot
                label={`Region Cover · ${lt(region.name)}`}
                targetType="site_section"
                targetId="regions_images"
                fieldKey={`regionImages.${region.id}`}
                slotKind="card"
                currentUrl={imgUrl}
                badgePosition="top-right"
                onUpdated={(res) => {
                  const imgs = (res.data as Record<string, unknown> | undefined)?.regionImages;
                  if (imgs && typeof imgs === 'object') {
                    setRegionImages(imgs as Record<string, string>);
                  }
                }}
              >
                <div className="relative h-52 w-full overflow-hidden bg-[#0F1B2E]">
                  {isCustomPhotoUrl(imgUrl) ? (
                    <img
                      src={resolveMediaUrl(imgUrl)}
                      alt={lt(region.name)}
                      onError={handleImageError}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <PhotoPlaceholderFrame title={lt(region.name)} />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1322]/55 via-transparent to-transparent" />

                  {/* Top-Left Numeral & Kanji Badge */}
                  <div className="absolute left-3.5 top-3.5 rounded-md bg-[#0B1322]/80 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md">
                    <span>{String(idx + 1).padStart(2, '0')}</span>
                    <span className="mx-1.5 text-white/40">·</span>
                    <span className="font-mincho text-[#E6B85C]">{region.kanji}</span>
                  </div>

                  {/* Bottom-Left Elevation Pill */}
                  <div className="absolute bottom-3 left-3.5 rounded-md bg-white/95 px-2.5 py-1 text-xs font-medium text-[#0F1B2E] tabular-nums">
                    {region.altitudeRange}
                  </div>
                  <div className="absolute bottom-3 right-3.5 rounded-md bg-[#0B1322]/80 px-2 py-1 text-[11px] font-semibold text-[#E6B85C] backdrop-blur-md tabular-nums">
                    {region.matchedExps.length}{' '}
                    {locale === 'ja' ? 'ルート' : region.matchedExps.length === 1 ? 'route' : 'routes'}
                  </div>
                </div>
              </EditableImageSlot>

                <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="text-[13px] font-medium text-[#9A6B16]">
                    {lt(region.bestSeason)}
                  </div>
                  <Link to={region.targetHref} className="block">
                    <h3
                      className={`mt-1.5 text-2xl font-semibold text-[#0F1B2E] transition-colors group-hover:text-[#D9381E] ${
                        locale === 'ja' ? 'font-mincho' : 'font-serif'
                      }`}
                    >
                      {lt(region.name)}
                    </h3>
                  </Link>
                  <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-slate-600">
                    {lt(region.description)}
                  </p>
                </div>

                <Link
                  to={region.targetHref}
                  className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[13px] font-medium text-[#0F1B2E] transition-colors group-hover:text-[#D9381E]"
                >
                  <span>
                    {region.isTourOrActivity
                      ? locale === 'ja'
                        ? 'ツアー・体験一覧を見る'
                        : 'View Tours & Activities'
                      : locale === 'ja'
                        ? 'この地域のトレックを見る'
                        : 'View Treks'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
