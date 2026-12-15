import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Mountain, Search, X } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { PhotoPlaceholderFrame } from '../components/PhotoPlaceholderFrame';
import { fetchExpeditions, resolveMediaUrl } from '../services/api';
import type { DifficultyGrade, Expedition } from '../types/api';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { fromPrice } from '../utils/pricing';
import { isTourExpedition, resolveEffectiveRegion, type ShowcaseRegionKey } from '../utils/region';
import { useDocumentHead } from '../utils/seo';

const REGION_LABELS: Record<'all' | ShowcaseRegionKey, { ja: string; en: string }> = {
  all: { ja: 'すべてのトレッキング', en: 'All Treks' },
  everest: { ja: 'エベレスト / クンブ', en: 'Everest / Khumbu' },
  annapurna: { ja: 'アンナプルナ', en: 'Annapurna' },
  langtang: { ja: 'ランタン', en: 'Langtang' },
  manaslu: { ja: 'マナスル & ムスタン', en: 'Manaslu & Mustang' },
  kanchenjunga: { ja: 'カンチェンジュンガ', en: 'Kanchenjunga' },
  dhaulagiri: { ja: 'ダウラギリ & ドルポ', en: 'Dhaulagiri & Dolpo' },
  tours: { ja: 'ツアー・遊覧飛行', en: 'Tours & Flights' },
};

export const AllTreksPage: React.FC = () => {
  const { locale, lt, formatPrice } = useLocale();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRegion = (searchParams.get('region') as 'all' | ShowcaseRegionKey | null) ?? 'all';
  const [expeditions, setExpeditions] = useState<Expedition[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'all' | ShowcaseRegionKey>(initialRegion);
  const [gradeFilter, setGradeFilter] = useState<'all' | DifficultyGrade>('all');
  const [altFilter, setAltFilter] = useState<'all' | '5000+' | '<5000'>('all');

  useEffect(() => {
    const paramRegion = searchParams.get('region') as ShowcaseRegionKey | null;
    if (paramRegion && paramRegion in REGION_LABELS && paramRegion !== 'tours') {
      setRegionFilter(paramRegion);
    } else if (!paramRegion) {
      setRegionFilter('all');
    }
  }, [searchParams]);

  useDocumentHead(
    locale === 'ja'
      ? 'ネパール全トレッキング一覧 | ヒマラヤ景色'
      : 'All Himalayan Treks | Himalaya Keshiki',
    locale === 'ja'
      ? 'エベレスト、アンナプルナ、マナスル、ランタン、カンチェンジュンガなど全ヒマラヤ・トレッキングルート一覧。'
      : 'Browse every curated Himalayan trek across Everest, Annapurna, Manaslu, Langtang, Kanchenjunga, and Dhaulagiri.',
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fetchExpeditions()
      .then(setExpeditions)
      .finally(() => setLoading(false));
  }, []);

  const treks = useMemo(
    () =>
      expeditions.filter(
        (e) => e.navGroup !== 'Activities' && e.navGroup !== 'Tour' && !isTourExpedition(e),
      ),
    [expeditions],
  );

  const availableRegions = useMemo(() => {
    const present = new Set(treks.map((t) => resolveEffectiveRegion(t)));
    const order: ShowcaseRegionKey[] = [
      'everest',
      'annapurna',
      'langtang',
      'manaslu',
      'kanchenjunga',
      'dhaulagiri',
    ];
    return ['all' as const, ...order.filter((r) => present.has(r))];
  }, [treks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return treks.filter((exp) => {
      if (regionFilter !== 'all' && resolveEffectiveRegion(exp) !== regionFilter) return false;
      if (gradeFilter !== 'all' && exp.grade !== gradeFilter) return false;
      if (altFilter === '5000+' && exp.maxAltitudeM < 5000) return false;
      if (altFilter === '<5000' && exp.maxAltitudeM >= 5000) return false;
      if (!q) return true;
      const hay = `${exp.title.en} ${exp.title.ja} ${exp.subtitle.en} ${exp.maxAltitudeM} ${exp.region}`.toLowerCase();
      return hay.includes(q);
    });
  }, [treks, regionFilter, gradeFilter, altFilter, query]);

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-24 text-[#0F1B2E]">
      {/* Page Hero */}
      <section className="bg-[#0E1729] py-16 text-white sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E6B85C]">
            {locale === 'ja' ? 'ヒマラヤ景色 · 全トレッキングアーカイブ' : 'HIMALAYA KESHIKI · COMPLETE TREK DIRECTORY'}
          </div>
          <h1
            className={`mt-3 font-medium leading-[1.12] text-white ${
              locale === 'ja' ? 'font-mincho' : 'font-serif'
            }`}
            style={{ fontSize: 'clamp(2.25rem, 4.5vw, 3.8rem)' }}
          >
            {locale === 'ja' ? 'ネパール全トレッキングルート' : 'All Himalayan Treks'}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-200/90">
            {locale === 'ja'
              ? 'クンブ、アンナプルナ、マナスル、ランタン、カンチェンジュンガなど、全山域の厳選トレッキングを比較・検索できます。'
              : 'Explore, filter, and compare every guided trekking expedition across Nepal’s major and remote Himalayan corridors.'}
          </p>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-8">
        <div className="space-y-4 rounded-lg border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            {/* Region Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {availableRegions.map((reg) => {
                const active = regionFilter === reg;
                return (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => {
                      setRegionFilter(reg);
                      if (reg === 'all') {
                        searchParams.delete('region');
                        setSearchParams(searchParams, { replace: true });
                      } else {
                        setSearchParams({ region: reg }, { replace: true });
                      }
                    }}
                    className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0F1B2E] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {REGION_LABELS[reg][locale]}
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={locale === 'ja' ? '山名・コース名で検索...' : 'Search trek, pass, or altitude...'}
                className="w-full bg-transparent text-sm text-[#0F1B2E] placeholder:text-slate-400 focus:outline-none sm:w-64"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear trek search"
                  className="text-slate-400 hover:text-[#0F1B2E]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">
                {locale === 'ja' ? '難易度:' : 'Grade:'}
              </span>
              {(['all', 'II', 'IV', 'IV+'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                    gradeFilter === g
                      ? 'bg-[#D9381E] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {g === 'all' ? (locale === 'ja' ? 'すべて' : 'All') : `Grade ${g}`}
                </button>
              ))}

              <span className="ml-2 text-xs font-semibold text-slate-500">
                {locale === 'ja' ? '標高:' : 'Altitude:'}
              </span>
              {(['all', '5000+', '<5000'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAltFilter(a)}
                  className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                    altFilter === a
                      ? 'bg-[#D9381E] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {a === 'all' ? (locale === 'ja' ? 'すべて' : 'Any') : a}
                </button>
              ))}
            </div>

            <div className="text-xs font-semibold text-slate-500 tabular-nums">
              {filtered.length} {locale === 'ja' ? 'ルート表示中' : 'treks shown'}
            </div>
          </div>
        </div>
      </section>

      {/* Grid */}
      <section className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-8">
        {loading ? (
          <div className="py-20 text-center text-sm text-slate-500">
            {locale === 'ja' ? 'ルートを読み込み中...' : 'Loading Himalayan treks...'}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Mountain className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="mt-3 font-serif text-2xl font-medium text-[#0F1B2E]">
              {locale === 'ja' ? '該当するトレッキングが見つかりませんでした' : 'No Matching Treks Found'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setRegionFilter('all');
                setGradeFilter('all');
                setAltFilter('all');
              }}
              className="mt-4 rounded-md bg-[#D9381E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
            >
              {locale === 'ja' ? 'フィルターをリセット' : 'Reset Filters'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((exp) => {
              const effRegion = resolveEffectiveRegion(exp);
              return (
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
                      {REGION_LABELS[effRegion][locale]}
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
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
};
