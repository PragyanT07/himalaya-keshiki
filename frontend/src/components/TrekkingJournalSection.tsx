import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { fetchJournalArticles, resolveMediaUrl } from '../services/api';
import type { JournalArticle, JournalPostRecord } from '../types/api';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { EditableImageSlot } from './EditableImageSlot';
import { PhotoPlaceholderFrame } from './PhotoPlaceholderFrame';

const CATEGORY_TAGS = [
  { ja: '安全・高山病対策', en: 'SAFETY & PHYSIOLOGY' },
  { ja: '2027年 航空・物流', en: 'LOGISTICS 2027' },
  { ja: '装備・レイヤリング', en: 'GEAR & PREPARATION' },
];

export const TrekkingJournalSection: React.FC<{ cmsPosts?: JournalPostRecord[] }> = ({
  cmsPosts,
}) => {
  const { locale, t, lt } = useLocale();
  const navigate = useNavigate();
  const [fallbackArticles, setFallbackArticles] = useState<JournalArticle[]>([]);
  const [imageOverrides, setImageOverrides] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchJournalArticles().then(setFallbackArticles);
  }, []);

  const articles: (JournalArticle & {
    slug?: string;
    bodyEn?: string;
    bodyJa?: string;
    relatedExpeditionSlug?: string;
  })[] =
    cmsPosts && cmsPosts.length > 0
      ? cmsPosts.map((p) => ({
          id: p.id,
          slug: p.slug,
          tag: { ja: p.category, en: p.category },
          title: { ja: p.titleJa || p.titleEn, en: p.titleEn },
          excerpt: { ja: p.excerptJa || p.excerptEn, en: p.excerptEn },
          readTime: p.readTime,
          imageUrl: p.heroImage,
          targetPath: p.relatedExpeditionSlug
            ? `/trek/${p.relatedExpeditionSlug}`
            : '/#travel-journal',
          bodyEn: p.bodyEn,
          bodyJa: p.bodyJa,
          relatedExpeditionSlug: p.relatedExpeditionSlug,
        }))
      : fallbackArticles;

  return (
    <section
      id="travel-journal"
      className="border-b border-slate-200/80 bg-[#F8FAFC] py-24 text-[#0F1B2E]"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-8 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D9381E]">
              {t('journalEyebrow')}
            </div>
            <h2
              className={`mt-2 font-medium text-[#0F1B2E] ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
              style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)' }}
            >
              {t('journalTitle')}
            </h2>
            <p className="mt-2 max-w-2xl text-base leading-[1.65] text-slate-600">
              {t('journalSubtitle')}
            </p>
          </div>
          <Link
            to="/blog"
            className="inline-flex shrink-0 items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-[#0F1B2E] shadow-sm transition-colors hover:border-[#D9381E] hover:text-[#D9381E]"
          >
            <span>{locale === 'ja' ? 'すべてのブログ記事を見る' : 'View All Blog Articles'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {articles.length === 0 ? (
          <div className="mt-10 rounded-lg border border-slate-200/85 bg-white p-10 text-center text-base text-slate-600">
            {locale === 'ja'
              ? 'フィールドジャーナル記事は現在準備中です。'
              : 'Field journal dispatches are currently being prepared.'}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-3">
            {articles.map((art, idx) => {
              const imgUrl = imageOverrides[art.id] || art.imageUrl;
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => navigate(`/blog/${art.slug || art.id}`)}
                  className="group flex flex-col justify-between overflow-hidden rounded-lg border border-slate-200/85 bg-white text-left shadow-[0_4px_20px_rgba(15,27,46,0.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_34px_rgba(15,27,46,0.09)]"
                >
                  <div className="w-full">
                    <EditableImageSlot
                      label={`Journal Cover · ${lt(art.title)}`}
                      targetType="journal_post"
                      targetId={art.slug || art.id}
                      slotKind="card"
                      currentUrl={imgUrl}
                      badgePosition="top-right"
                      onUpdated={(res) => {
                        if (typeof res.heroImage === 'string') {
                          setImageOverrides((prev) => ({ ...prev, [art.id]: res.heroImage as string }));
                        }
                      }}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0E1729]">
                        {isCustomPhotoUrl(imgUrl) ? (
                          <img
                            src={resolveMediaUrl(imgUrl)}
                            alt={lt(art.title)}
                            onError={handleImageError}
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        ) : (
                          <PhotoPlaceholderFrame title={lt(art.title)} />
                        )}
                      </div>
                    </EditableImageSlot>
                    <div className="p-6">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-[#F4EFE6] px-2.5 py-1 text-[13px] font-semibold tracking-wider text-[#9A6B16]">
                          {lt(CATEGORY_TAGS[idx] ?? art.tag)}
                        </span>
                        <span className="text-[13px] font-medium text-slate-400">{art.readTime}</span>
                      </div>
                      <h3
                        className={`mt-3.5 text-xl font-semibold leading-snug text-[#0F1B2E] transition-colors group-hover:text-[#D9381E] sm:text-2xl ${
                          locale === 'ja' ? 'font-mincho' : 'font-serif'
                        }`}
                      >
                        {lt(art.title)}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-slate-600">
                        {lt(art.excerpt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex w-full items-center justify-between border-t border-slate-100 px-6 py-3.5 text-[13px] font-medium text-[#0F1B2E] transition-colors group-hover:text-[#D9381E]">
                    <span>{locale === 'ja' ? 'フィールドガイドを読む' : 'Read Field Guide'}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
