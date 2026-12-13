import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PenLine, Star } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { fetchTrekkerStories } from '../services/api';
import type { RegionId, TrekkerStory } from '../types/api';
import { ShareStoryModal } from './ShareStoryModal';

const STORY_TABS: { id: 'all' | RegionId; label: { ja: string; en: string } }[] = [
  { id: 'all', label: { ja: 'すべて', en: 'All' } },
  { id: 'everest', label: { ja: 'エベレスト', en: 'Everest' } },
  { id: 'annapurna', label: { ja: 'アンナプルナ', en: 'Annapurna' } },
  { id: 'manaslu', label: { ja: 'マナスル', en: 'Manaslu' } },
  { id: 'langtang', label: { ja: 'ランタン', en: 'Langtang' } },
];

const REGION_TAG_NAMES: Record<RegionId, string> = {
  everest: 'Everest / Khumbu',
  annapurna: 'Annapurna',
  manaslu: 'Manaslu',
  langtang: 'Langtang',
  'upper-mustang': 'Upper Mustang',
  dolpo: 'Dolpo',
  kanchenjunga: 'Kanchenjunga',
  'makalu-barun': 'Makalu Barun',
  dhaulagiri: 'Dhaulagiri',
};

function getInitials(name: string): string {
  const clean = name.replace(/\(.*?\)/g, '').trim();
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export const TrekkerStories: React.FC = () => {
  const { locale, t, lt } = useLocale();
  const [regionFilter, setRegionFilter] = useState<'all' | RegionId>('all');
  const [allStories, setAllStories] = useState<TrekkerStory[]>([]);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    fetchTrekkerStories().then(setAllStories);
  }, []);

  const stories =
    regionFilter === 'all'
      ? allStories
      : allStories.filter((s) => s.region === regionFilter);

  return (
    <section
      id="trekker-stories"
      className="border-b border-slate-200/80 bg-[#F4F6F9] py-24 text-[#0F1B2E]"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-slate-200/80 pb-8 lg:flex-row lg:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D9381E]">
                {t('storiesEyebrow')}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200/90 bg-white px-3 py-1 text-xs font-medium text-[#0F1B2E] shadow-sm">
                <Star className="h-3.5 w-3.5 fill-[#D9381E] text-[#D9381E]" />
                <span className="tabular-nums">4.95 / 5</span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-600">
                  {locale === 'ja'
                    ? '1,420件以上の認証レビュー'
                    : 'Based on 1,420+ Verified Reviews'}
                </span>
              </span>
            </div>
            <h2
              className={`mt-3 font-medium text-[#0F1B2E] ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
              style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)' }}
            >
              {t('storiesTitle')}
            </h2>
            <p className="mt-2 text-base leading-[1.65] text-slate-600">{t('storiesSubtitle')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Interactive Region Filter Tabs */}
            <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-200/90 bg-white p-1.5 shadow-sm">
              {STORY_TABS.map((tab) => {
                const active = regionFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRegionFilter(tab.id)}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#0E1729] text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F1B2E]'
                    }`}
                  >
                    {lt(tab.label)}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-2 rounded-md bg-[#D9381E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#B91C1C]"
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>
                {locale === 'ja' ? '体験記を投稿する' : 'Share Your Expedition Story'}
              </span>
            </button>
          </div>
        </div>

        {stories.length === 0 ? (
          <div className="mt-10 rounded-lg border border-slate-200/85 bg-white p-10 text-center">
            <p className="text-base text-slate-600">
              {locale === 'ja'
                ? 'この山域の体験記はまだ登録されていません。最初のレポートを投稿しませんか？'
                : 'No field reports yet for this region. Be the first trekker to share your story.'}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setRegionFilter('all')}
                className="rounded-md border border-slate-200 px-4 py-2 text-sm font-medium text-[#0F1B2E] hover:bg-slate-50"
              >
                {locale === 'ja' ? 'すべて表示' : 'Show All Regions'}
              </button>
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="rounded-md bg-[#D9381E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C]"
              >
                {locale === 'ja' ? '体験記を投稿する' : 'Share Your Expedition Story'}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {stories.map((story) => (
              <article
                key={story.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200/85 bg-white p-7 shadow-[0_4px_20px_rgba(15,27,46,0.04)] transition-shadow hover:shadow-[0_12px_30px_rgba(15,27,46,0.08)]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-[#FDF2F0] px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#D9381E]">
                      {REGION_TAG_NAMES[story.region] ?? story.region}
                    </span>
                    <div className="flex items-center gap-2.5 text-xs text-slate-500">
                      <span className="rounded-md bg-[#F4EFE6] px-2 py-0.5 font-medium text-[#9A6B16] tabular-nums">
                        {story.summitElevationM.toLocaleString()}m
                      </span>
                      <span>{lt(story.season)}</span>
                    </div>
                  </div>

                  <p className="mt-5 font-serif text-lg leading-relaxed text-[#0F1B2E] sm:text-xl">
                    &ldquo;{lt(story.quote)}&rdquo;
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#0E1729] text-xs font-semibold text-white">
                      {getInitials(story.trekkerName)}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#0F1B2E]">
                        {story.trekkerName}
                      </div>
                      <div className="text-xs text-slate-500">{lt(story.origin)}</div>
                    </div>
                  </div>

                  <Link
                    to={`/trek/${story.expeditionSlug}`}
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-[#0F1B2E] transition-colors hover:text-[#D9381E]"
                  >
                    <span>{lt(story.expeditionTitle)}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <ShareStoryModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        onSubmitted={(created) => {
          setAllStories((prev) => [created, ...prev]);
        }}
      />
    </section>
  );
};
