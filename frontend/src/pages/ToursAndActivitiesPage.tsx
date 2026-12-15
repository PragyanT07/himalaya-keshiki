import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Compass, Search, X } from 'lucide-react';
import { PhotoPlaceholderFrame } from '../components/PhotoPlaceholderFrame';
import { useLocale } from '../context/LocaleContext';
import { fetchCategories, fetchExpeditions, resolveMediaUrl } from '../services/api';
import type { CatalogCategoryRecord, Expedition } from '../types/api';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { fromPrice } from '../utils/pricing';
import { isTourExpedition } from '../utils/region';
import { useDocumentHead } from '../utils/seo';

type TourCategoryFilter = 'all' | string;

const DEFAULT_CATEGORY_LABELS: Record<string, { ja: string; en: string }> = {
  all: { ja: 'すべてのツアー・体験', en: 'All Tours & Activities' },
  'overland-jeep': { ja: '4WDジープ・陸路ツアー', en: 'Overland & 4WD Jeep Tours' },
  'mountain-flight': { ja: '遊覧飛行・ヘリツアー', en: 'Mountain Flights & Heli' },
  'cultural-heritage': { ja: '文化・世界遺産・サファリ', en: 'Cultural & Heritage Tours' },
  activities: { ja: 'アクティビティ', en: 'Activities' },
  tours: { ja: 'ツアー全般', en: 'Tours' },
};

function matchesTourCategory(exp: Expedition, categoryFilter: string): boolean {
  if (categoryFilter === 'all') return true;
  if (categoryFilter === 'tours') return isTourExpedition(exp) || exp.navGroup === 'Tour';
  if (categoryFilter === 'activities') return exp.navGroup === 'Activities';
  const hay = `${exp.category ?? ''} ${exp.navGroup ?? ''} ${exp.region ?? ''} ${exp.slug} ${exp.title.en}`.toLowerCase();
  if (categoryFilter === 'overland-jeep') {
    return exp.category === 'overland-jeep' || hay.includes('jeep') || hay.includes('overland');
  }
  if (categoryFilter === 'mountain-flight') {
    return exp.category === 'mountain-flight' || hay.includes('flight') || hay.includes('heli');
  }
  if (categoryFilter === 'cultural-heritage') {
    return (
      exp.category === 'cultural-heritage' ||
      hay.includes('cultural') ||
      hay.includes('heritage') ||
      hay.includes('chitwan') ||
      hay.includes('kathmandu') ||
      hay.includes('pokhara')
    );
  }
  return hay.includes(categoryFilter.toLowerCase());
}

export const ToursAndActivitiesPage: React.FC = () => {
  const { locale, lt, formatPrice } = useLocale();
  const [searchParams, setSearchParams] = useSearchParams();
  const [expeditions, setExpeditions] = useState<Expedition[]>([]);
  const [categories, setCategories] = useState<CatalogCategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<TourCategoryFilter>(
    searchParams.get('category') ?? 'all',
  );

  useDocumentHead(
    locale === 'ja'
      ? 'ツアー・その他アクティビティ一覧 | ヒマラヤ景色'
      : 'Tours & Other Activities | Himalaya Keshiki',
    locale === 'ja'
      ? 'エベレスト遊覧飛行、ヘリコプターツアー、ムスタン4WDジープ旅、カトマンズ世界遺産巡りなど多彩なツアーと体験。'
      : 'Browse curated Nepal tours, overland 4WD jeep expeditions, Everest scenic flights, and cultural heritage experiences.',
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    Promise.all([fetchExpeditions(), fetchCategories()])
      .then(([exps, cats]) => {
        setExpeditions(exps);
        setCategories(cats);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    setCategoryFilter(paramCat || 'all');
  }, [searchParams]);

  const toursAndActivities = useMemo(
    () =>
      expeditions.filter(
        (e) =>
          isTourExpedition(e) ||
          e.navGroup === 'Tour' ||
          e.navGroup === 'Activities' ||
          e.category === 'overland-jeep' ||
          e.category === 'mountain-flight' ||
          e.category === 'cultural-heritage',
      ),
    [expeditions],
  );

  const filterTabs = useMemo(() => {
    const activityCats = categories.filter((c) => c.groupType === 'activity-category');
    const dynamicTabs = activityCats.map((c) => ({
      slug: c.slug,
      label: { ja: c.nameJa, en: c.nameEn },
    }));
    const baseSlugs = ['overland-jeep', 'mountain-flight', 'cultural-heritage'];
    const merged: Array<{ slug: string; label: { ja: string; en: string } }> = [
      { slug: 'all', label: DEFAULT_CATEGORY_LABELS.all },
      ...dynamicTabs,
    ];
    for (const slug of baseSlugs) {
      if (!merged.some((m) => m.slug === slug)) {
        merged.push({ slug, label: DEFAULT_CATEGORY_LABELS[slug] });
      }
    }
    return merged;
  }, [categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return toursAndActivities.filter((exp) => {
      if (!matchesTourCategory(exp, categoryFilter)) return false;
      if (!q) return true;
      const hay = `${exp.title.en} ${exp.title.ja} ${exp.subtitle.en} ${exp.category ?? ''} ${exp.navGroup ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [toursAndActivities, categoryFilter, query]);

  const getCategoryLabel = (exp: Expedition): string => {
    const cat = exp.category ?? '';
    const match = filterTabs.find((t) => t.slug === cat);
    if (match) return match.label[locale];
    if (exp.navGroup === 'Activities') return DEFAULT_CATEGORY_LABELS.activities[locale];
    return DEFAULT_CATEGORY_LABELS.tours[locale];
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-24 text-[#0F1B2E]">
      {/* Page Hero */}
      <section className="bg-[#0E1729] py-16 text-white sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E6B85C]">
            {locale === 'ja'
              ? 'ヒマラヤ景色 · ツアー & アクティビティ'
              : 'HIMALAYA KESHIKI · TOURS & EXPERIENCES'}
          </div>
          <h1
            className={`mt-3 font-medium leading-[1.12] text-white ${
              locale === 'ja' ? 'font-mincho' : 'font-serif'
            }`}
            style={{ fontSize: 'clamp(2.25rem, 4.5vw, 3.8rem)' }}
          >
            {locale === 'ja' ? 'ツアー・その他のアクティビティ' : 'Tours & Other Activities'}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-200/90">
            {locale === 'ja'
              ? '4WDジープでの秘境陸路旅、エベレスト遊覧飛行、ヘリコプターチャーター、世界遺産文化ツアーまで幅広くご案内します。'
              : 'Explore overland 4WD jeep journeys, Everest scenic mountain flights, helicopter tours, and curated cultural heritage experiences across Nepal.'}
          </p>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-8">
        <div className="space-y-4 rounded-lg border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              {filterTabs.map((tab) => {
                const active = categoryFilter === tab.slug;
                return (
                  <button
                    key={tab.slug}
                    type="button"
                    onClick={() => {
                      setCategoryFilter(tab.slug);
                      if (tab.slug === 'all') {
                        searchParams.delete('category');
                        setSearchParams(searchParams, { replace: true });
                      } else {
                        setSearchParams({ category: tab.slug }, { replace: true });
                      }
                    }}
                    className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0F1B2E] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label[locale]}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  locale === 'ja'
                    ? 'ツアー・遊覧飛行・アクティビティを検索...'
                    : 'Search tours, flights, or activities...'
                }
                className="w-full bg-transparent text-sm text-[#0F1B2E] placeholder:text-slate-400 focus:outline-none sm:w-64"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear tour search"
                  className="text-slate-400 hover:text-[#0F1B2E]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-slate-500">
            <Link to="/treks" className="text-[#D9381E] hover:underline">
              {locale === 'ja' ? '← トレッキング一覧を見る' : '← Browse All Himalayan Treks'}
            </Link>
            <span className="tabular-nums">
              {filtered.length} {locale === 'ja' ? '件表示中' : 'experiences shown'}
            </span>
          </div>
        </div>
      </section>

      {/* Grid */}
      <section className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-8">
        {loading ? (
          <div className="py-20 text-center text-sm text-slate-500">
            {locale === 'ja' ? 'ツアーを読み込み中...' : 'Loading tours & activities...'}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Compass className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="mt-3 font-serif text-2xl font-medium text-[#0F1B2E]">
              {locale === 'ja'
                ? '該当するツアー・アクティビティが見つかりませんでした'
                : 'No Matching Tours or Activities Found'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategoryFilter('all');
                searchParams.delete('category');
                setSearchParams(searchParams, { replace: true });
              }}
              className="mt-4 rounded-md bg-[#D9381E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
            >
              {locale === 'ja' ? 'フィルターをリセット' : 'Reset Filters'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((exp) => (
              <article
                key={exp.id}
                className="group flex flex-col overflow-hidden rounded-lg border border-slate-200/85 bg-white shadow-[0_4px_20px_rgba(15,27,46,0.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(15,27,46,0.10)]"
              >
                <div className="relative h-56 overflow-hidden bg-[#0E1729]">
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
                  <div className="absolute left-3.5 top-3.5 rounded-md bg-[#0B1322]/85 px-2.5 py-1 text-xs font-medium text-[#E6B85C] backdrop-blur-md">
                    {getCategoryLabel(exp)}
                  </div>
                  <div className="absolute right-3.5 top-3.5 rounded-md bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#0F1B2E]">
                    Grade {exp.grade}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <h2
                      className={`text-xl font-semibold leading-snug text-[#0F1B2E] ${
                        locale === 'ja' ? 'font-mincho' : 'font-serif'
                      }`}
                    >
                      {lt(exp.title)}
                    </h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {lt(exp.subtitle)}
                    </p>
                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs">
                      <div>
                        <div className="text-slate-400">{locale === 'ja' ? '標高' : 'Altitude'}</div>
                        <div className="font-semibold text-[#0F1B2E] tabular-nums">
                          {exp.maxAltitudeM.toLocaleString()}m
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">{locale === 'ja' ? '日数' : 'Duration'}</div>
                        <div className="font-semibold text-[#0F1B2E] tabular-nums">
                          {exp.durationDays} {locale === 'ja' ? '日間' : 'Days'}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">{locale === 'ja' ? '料金' : 'From'}</div>
                        <div className="font-semibold text-[#9A6B16] tabular-nums">
                          {formatPrice(fromPrice(exp).usd, fromPrice(exp).jpy)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <Link
                    to={`/trek/${exp.slug}`}
                    className="mt-5 inline-flex items-center justify-between rounded-md bg-[#0F1B2E] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#D9381E]"
                  >
                    <span>{locale === 'ja' ? '詳細を見る' : 'Open Dossier'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
