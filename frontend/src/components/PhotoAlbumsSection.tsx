import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { fetchPhotoAlbums, fetchSiteContent, resolveMediaUrl } from '../services/api';
import type { PhotoAlbumItem } from '../types/api';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { EditableImageSlot } from './EditableImageSlot';
import { PhotoPlaceholderFrame } from './PhotoPlaceholderFrame';

type AlbumRegionFilter = 'all' | 'khumbu' | 'annapurna' | 'manaslu' | 'langtang';

const FILTER_PILLS: { id: AlbumRegionFilter; label: { ja: string; en: string } }[] = [
  { id: 'all', label: { ja: 'すべて', en: 'All' } },
  { id: 'khumbu', label: { ja: 'クンブ', en: 'Khumbu' } },
  { id: 'annapurna', label: { ja: 'アンナプルナ', en: 'Annapurna' } },
  { id: 'manaslu', label: { ja: 'マナスル', en: 'Manaslu' } },
  { id: 'langtang', label: { ja: 'ランタン', en: 'Langtang' } },
];

function matchesRegion(locationEn: string, filter: AlbumRegionFilter): boolean {
  if (filter === 'all') return true;
  const loc = locationEn.toLowerCase();
  if (filter === 'khumbu') return loc.includes('khumbu') || loc.includes('gokyo');
  if (filter === 'annapurna') return loc.includes('annapurna') || loc.includes('mardi');
  if (filter === 'manaslu') return loc.includes('manaslu');
  if (filter === 'langtang') return loc.includes('langtang');
  return true;
}

export const PhotoAlbumsSection: React.FC = () => {
  const { locale, t, lt } = useLocale();
  const [albums, setAlbums] = useState<PhotoAlbumItem[]>([]);
  const [regionFilter, setRegionFilter] = useState<AlbumRegionFilter>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const loadAlbums = async () => {
    const [baseAlbums, siteContent] = await Promise.all([
      fetchPhotoAlbums(),
      fetchSiteContent(),
    ]);
    const cmsAlbums = siteContent?.sections?.gallery_archive?.albums;
    if (Array.isArray(cmsAlbums) && cmsAlbums.length > 0) {
      const normalized = (cmsAlbums as Array<Record<string, unknown>>).map((a, i) => ({
        id: String(a.id ?? `plate-${i}`),
        title: (a.title as { ja: string; en: string }) ?? { ja: 'ヒマラヤ記録', en: 'Himalayan Plate' },
        location: (a.location as { ja: string; en: string }) ?? { ja: 'ヒマラヤ', en: 'Himalayas' },
        altitudeM: Number(a.altitudeM ?? 5000),
        caption: (a.caption as { ja: string; en: string }) ?? { ja: '現地アーカイブ', en: 'Field archive' },
        imageUrl: String(a.imageUrl ?? ''),
      }));
      setAlbums(normalized);
      return;
    }
    setAlbums(baseAlbums);
  };

  useEffect(() => {
    void loadAlbums();
    const onMediaUpdated = () => void loadAlbums();
    const onSiteUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ key?: string }>).detail;
      if (detail?.key === 'gallery_archive') void loadAlbums();
    };
    window.addEventListener('hk-media-updated', onMediaUpdated);
    window.addEventListener('hk-site-content-updated', onSiteUpdated);
    return () => {
      window.removeEventListener('hk-media-updated', onMediaUpdated);
      window.removeEventListener('hk-site-content-updated', onSiteUpdated);
    };
  }, []);

  useEffect(() => {
    if (lightboxIdx === null || albums.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight')
        setLightboxIdx((i) => (i === null ? 0 : (i + 1) % albums.length));
      if (e.key === 'ArrowLeft')
        setLightboxIdx((i) =>
          i === null ? 0 : (i - 1 + albums.length) % albums.length,
        );
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIdx, albums.length]);

  const filteredAlbums = useMemo(
    () => albums.filter((item) => matchesRegion(item.location.en, regionFilter)),
    [albums, regionFilter],
  );

  const heroPlate = filteredAlbums[0];
  const gridPlates = regionFilter === 'all' ? filteredAlbums.slice(1, 5) : filteredAlbums.slice(1);

  const openLightboxForId = (id: string) => {
    const idx = albums.findIndex((a) => a.id === id);
    setLightboxIdx(idx >= 0 ? idx : 0);
  };

  return (
    <section id="photo-albums" className="bg-[#111215] py-24 text-white">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        {/* Header & Interactive Region Filter Bar */}
        <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-8 lg:flex-row lg:items-end">
          <div>
            <div className="text-[13px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              {t('albumsEyebrow')}
            </div>
            <h2
              className={`mt-2 font-medium text-white ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
              style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)' }}
            >
              {t('albumsTitle')}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] p-1">
              {FILTER_PILLS.map((pill) => {
                const active = regionFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setRegionFilter(pill.id)}
                    className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
                      active
                        ? 'bg-white text-[#111215]'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {lt(pill.label)}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setLightboxIdx(0)}
              className="inline-flex items-center gap-2 rounded-md border border-white/20 px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-white hover:text-[#111215]"
            >
              <span>{t('albumsViewAll')}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Balanced, Symmetrical 12-Column Museum Exhibition Grid */}
        {heroPlate && (
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-12">
            <EditableImageSlot
              label={`Archive Plate · ${lt(heroPlate.title)}`}
              targetType="gallery_archive"
              targetId={heroPlate.id}
              slotKind="gallery"
              currentUrl={heroPlate.imageUrl}
              badgePosition="top-right"
              className={gridPlates.length > 0 ? 'md:col-span-6' : 'md:col-span-12'}
              onUpdated={() => void loadAlbums()}
            >
              <button
                type="button"
                onClick={() => openLightboxForId(heroPlate.id)}
                className={`group relative w-full overflow-hidden rounded-lg bg-[#1A1C21] text-left ring-1 ring-white/10 ${
                  gridPlates.length > 0
                    ? 'h-[320px] md:h-[520px]'
                    : 'h-[360px] md:h-[460px]'
                }`}
              >
                {isCustomPhotoUrl(heroPlate.imageUrl) ? (
                  <img
                    src={resolveMediaUrl(heroPlate.imageUrl)}
                    alt={lt(heroPlate.title)}
                    onError={handleImageError}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <PhotoPlaceholderFrame title={lt(heroPlate.title)} />
                )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#111215]/85 via-[#111215]/15 to-transparent" />

              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                <div>
                  <div className="text-[13px] text-slate-300">
                    {lt(heroPlate.location)} · {heroPlate.altitudeM.toLocaleString()}m
                  </div>
                  <div
                    className={`mt-1 text-xl text-white sm:text-2xl ${
                      locale === 'ja' ? 'font-mincho' : 'font-serif'
                    }`}
                  >
                    {lt(heroPlate.title)}
                  </div>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
                  <Maximize2 className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
            </EditableImageSlot>

            {gridPlates.length > 0 && (
              <div
                className={`grid gap-5 md:col-span-6 ${
                  gridPlates.length === 1
                    ? 'grid-cols-1 md:h-[520px]'
                    : 'grid-cols-1 sm:grid-cols-2 md:h-[520px]'
                }`}
              >
                {gridPlates.map((item) => (
                  <EditableImageSlot
                    key={item.id}
                    label={`Archive Plate · ${lt(item.title)}`}
                    targetType="gallery_archive"
                    targetId={item.id}
                    slotKind="gallery"
                    currentUrl={item.imageUrl}
                    badgePosition="top-right"
                    onUpdated={() => void loadAlbums()}
                  >
                    <button
                      type="button"
                      onClick={() => openLightboxForId(item.id)}
                      className={`group relative w-full overflow-hidden rounded-lg bg-[#1A1C21] text-left ring-1 ring-white/10 ${
                        gridPlates.length === 1
                          ? 'h-[320px] md:h-[520px]'
                          : 'h-[240px] md:h-[250px]'
                      }`}
                    >
                      {isCustomPhotoUrl(item.imageUrl) ? (
                        <img
                          src={resolveMediaUrl(item.imageUrl)}
                          alt={lt(item.title)}
                          onError={handleImageError}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <PhotoPlaceholderFrame title={lt(item.title)} />
                      )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111215]/85 via-[#111215]/15 to-transparent" />

                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                      <div>
                        <div className="text-[13px] text-slate-300">
                          {lt(item.location)} · {item.altitudeM.toLocaleString()}m
                        </div>
                        <div
                          className={`mt-0.5 text-lg leading-snug text-white ${
                            locale === 'ja' ? 'font-mincho' : 'font-serif'
                          }`}
                        >
                          {lt(item.title)}
                        </div>
                      </div>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
                        <Maximize2 className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </button>
                  </EditableImageSlot>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Full-Screen Curated Slide Presentation Modal */}
      {lightboxIdx !== null && albums[lightboxIdx] && (
        <div
          className="fixed inset-0 z-[100] flex flex-col justify-between bg-[#111215]/98 p-4 backdrop-blur-md sm:p-8"
          role="dialog"
          aria-modal="true"
        >
          {/* Top Presentation Header + Album Selector Tabs */}
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <div className="text-[13px] font-medium text-[#E6B85C]">
                {String(lightboxIdx + 1).padStart(2, '0')} /{' '}
                {String(albums.length).padStart(2, '0')} ·{' '}
                {lt(albums[lightboxIdx].location)} ·{' '}
                {albums[lightboxIdx].altitudeM.toLocaleString()}m
              </div>
              <h3
                className={`mt-1 text-xl text-white sm:text-2xl ${
                  locale === 'ja' ? 'font-mincho' : 'font-serif'
                }`}
              >
                {lt(albums[lightboxIdx].title)}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] p-1 lg:flex">
                {albums.map((alb, idx) => (
                  <button
                    key={alb.id}
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className={`rounded-md px-2.5 py-1 text-[13px] font-medium transition-colors ${
                      idx === lightboxIdx
                        ? 'bg-[#D9381E] text-white'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                aria-label="Close album presentation"
                className="rounded-md border border-white/15 p-2 text-white transition-colors hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Slide Stage with Smooth Framer Motion Transition */}
          <div className="relative mx-auto flex w-full max-w-6xl flex-1 items-center justify-center py-4">
            <button
              type="button"
              onClick={() =>
                setLightboxIdx((lightboxIdx - 1 + albums.length) % albums.length)
              }
              aria-label="Previous slide"
              className="absolute left-0 z-10 rounded-md border border-white/15 bg-[#111215]/85 p-3 text-white backdrop-blur-md transition-colors hover:bg-[#D9381E]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <AnimatePresence mode="wait">
              <motion.div
                key={albums[lightboxIdx].id}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="flex flex-col items-center"
              >
                {isCustomPhotoUrl(albums[lightboxIdx].imageUrl) ? (
                  <img
                    src={resolveMediaUrl(albums[lightboxIdx].imageUrl)}
                    alt={lt(albums[lightboxIdx].title)}
                    onError={handleImageError}
                    className="max-h-[62vh] w-auto rounded-lg object-contain ring-1 ring-white/15"
                  />
                ) : (
                  <div className="h-[52vh] w-[min(86vw,760px)] overflow-hidden rounded-lg ring-1 ring-white/15">
                    <PhotoPlaceholderFrame title={lt(albums[lightboxIdx].title)} />
                  </div>
                )}
                <p className="mt-3 text-center text-[15px] text-slate-300">
                  {lt(albums[lightboxIdx].location)} —{' '}
                  {albums[lightboxIdx].altitudeM.toLocaleString()}m ·{' '}
                  {lt(albums[lightboxIdx].title)}
                </p>
              </motion.div>
            </AnimatePresence>

            <button
              type="button"
              onClick={() => setLightboxIdx((lightboxIdx + 1) % albums.length)}
              aria-label="Next slide"
              className="absolute right-0 z-10 rounded-md border border-white/15 bg-[#111215]/85 p-3 text-white backdrop-blur-md transition-colors hover:bg-[#D9381E]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Thumbnail Strip */}
          <div className="mx-auto flex max-w-full gap-2 overflow-x-auto pb-1">
            {albums.map((thumb, idx) => (
              <button
                key={thumb.id}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className={`h-14 w-20 shrink-0 overflow-hidden rounded-md ring-1 transition-opacity ${
                  idx === lightboxIdx
                    ? 'opacity-100 ring-[#D9381E]'
                    : 'opacity-45 ring-white/20 hover:opacity-85'
                }`}
              >
                {isCustomPhotoUrl(thumb.imageUrl) ? (
                  <img
                    src={resolveMediaUrl(thumb.imageUrl)}
                    alt={lt(thumb.title)}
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
    </section>
  );
};
