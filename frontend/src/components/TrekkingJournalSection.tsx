import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, X } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { fetchJournalArticles, resolveMediaUrl } from '../services/api';
import type { JournalArticle, JournalPostRecord } from '../types/api';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { BlogRichContent } from '../utils/blogContent';
import { EditableImageSlot } from './EditableImageSlot';
import { PhotoPlaceholderFrame } from './PhotoPlaceholderFrame';

const CATEGORY_TAGS = [
  { ja: '安全・高山病対策', en: 'SAFETY & PHYSIOLOGY' },
  { ja: '2027年 航空・物流', en: 'LOGISTICS 2027' },
  { ja: '装備・レイヤリング', en: 'GEAR & PREPARATION' },
];

interface GuideBody {
  paragraphs: { ja: string[]; en: string[] };
  takeaways: { ja: string[]; en: string[] };
  ctaPath: string;
  ctaLabel: { ja: string; en: string };
}

const FIELD_GUIDE_CONTENT: Record<string, GuideBody> = {
  'journal-acclim': {
    paragraphs: {
      ja: [
        '標高3,000mを超えるヒマラヤでは、歩行速度よりも「睡眠標高の上げ方」が安全を左右します。ヒマラヤ景色では『Climb High, Sleep Low（高所へ登り、低所で眠る）』の原則に基づき、1日の睡眠高度上昇を原則400〜500m以内に抑える設計を採用しています。',
        'ナムチェバザール（3,440m）およびディンボチェ（4,410m）での2連泊順応日には、ただ休むのではなく、エベレスト・ビュー・ホテルやナンカルツァン尾根への軽負荷ハイクを組み込むことで赤血球生成を促します。',
        'すべての隊で朝07:00・夕19:00の2回、パルスオキシメーターによるSpO2（血中酸素飽和度）と心拍数を記録し、異常値が出た場合は即座に専属シェルパリーダーが日程調整や携帯高圧室（Gamow PAC）による処置を判断します。',
      ],
      en: [
        'Above 3,000 meters, safe acclimatization is governed less by walking pace than by how steadily your sleeping elevation rises. Our itineraries follow the classic Climb High, Sleep Low rule—capping net sleeping altitude gain around 400–500 meters per day.',
        'Rest days in Namche Bazaar (3,440m) and Dingboche (4,410m) are active recovery stages: short morning ascents toward Everest View or Nangkartshang Ridge stimulate red blood cell adaptation before returning lower to sleep.',
        'Every expedition team logs morning (07:00) and evening (19:00) SpO2 readings and resting heart rate. If any trekker shows early AMS signs, our NMA-certified Sherpa leader adjusts pacing immediately and carries a portable Gamow PAC hyperbaric bag and supplemental oxygen.',
      ],
    },
    takeaways: {
      ja: [
        '1日あたり3.5〜4.5Lの水分補給（温かい生姜湯・白湯）',
        'ナムチェ（3,440m）とディンボチェ（4,410m）での順応連泊',
        '朝夕2回のSpO2記録とGarmins inReach衛星連絡',
      ],
      en: [
        'Hydrate 3.5–4.5L daily with warm ginger tea and boiled water',
        'Two-night acclimatization stops at Namche (3,440m) and Dingboche (4,410m)',
        'Twice-daily SpO2 logging plus Gamow PAC & Garmin inReach backup',
      ],
    },
    ctaPath: '/trek/everest-base-camp-kala-patthar',
    ctaLabel: { ja: 'EBC 14日間ドシエを見る', en: 'Inspect EBC 14-Day Dossier' },
  },
  'journal-lukla': {
    paragraphs: {
      ja: [
        '春（4〜5月）および秋（10〜11月）のピークシーズンは、カトマンズ空港の滑走路混雑緩和のため、ルクラ行き国内線の多くがラメチャップ（マンタリ）空港発着へ振り替えられます。',
        'ラメチャップへはカトマンズから深夜01:30〜02:00出発の専用車で約4.5〜5時間の移動となります。ヒマラヤ景色では前日にタメルでブリーフィングを済ませ、清潔なプライベート車両と専属スタッフ同行で安全に移動します。',
        'また、山の天候急変による欠航リスクに備え、日程には1日の予備日を組み込み、希望者にはゴラクシェプまたはルクラからのヘリコプターチャーター手配も24時間対応しています。',
      ],
      en: [
        'During peak spring (April–May) and autumn (October–November) trekking windows, Nepal’s aviation authority routes most Lukla Twin Otter flights through Ramechhap (Manthali) Airport to avoid Kathmandu air-traffic holding delays.',
        'Our Thamel desk arranges private air-conditioned transfers departing Kathmandu around 01:30–02:00 AM (~4.5 hours), arriving well ahead of the early-morning mountain weather window with a Sherpa coordinator handling boarding.',
        'We also build contingency buffer guidance into every Khumbu itinerary and offer on-demand helicopter return options from Gorakshep or Lukla if mountain clouds close fixed-wing operations.',
      ],
    },
    takeaways: {
      ja: [
        'ピーク期はカトマンズ発専用車でラメチャップ空港へ直行',
        '早朝便（06:15〜08:30）の確保により欠航リスクを低減',
        'ヘリコプター振替・予備日設計の事前サポート完備',
      ],
      en: [
        'Private pre-dawn vehicle transfer from Thamel to Ramechhap Airport',
        'Priority early-morning flight slots (06:15–08:30) before valley clouds build',
        'Optional helicopter charter backup from Lukla or Gorakshep',
      ],
    },
    ctaPath: '/trek/everest-base-camp-kala-patthar',
    ctaLabel: { ja: 'ルクラ発着・EBC行程を確認', en: 'View EBC Flight & Trail Log' },
  },
  'journal-layering': {
    paragraphs: {
      ja: [
        'ヒマラヤの1日は「真夏の日差し」と「氷点下15℃の夜明け」が同居します。快適さと低体温症予防を両立する鍵は、吸汗・保温・防風・停滞着の4層レイヤリングです。',
        'ベースレイヤーには濡れても冷えにくいメリノウール（200g/m²前後）を選び、ミドルに通気性の高いグリッドフリース、アウターにゴアテックス等の防水透湿シェルを組み合わせます。',
        'カラパタールやトロン・ラ峠の夜明け前アタックでは、800FPクラスの厚手ビレイ用ダウンジャケットと防風オーバーミトンが必須です。なお、高品質ダウンと寝袋はカトマンズでのレンタルも承っています。',
      ],
      en: [
        'A single Himalayan trekking day spans warm sunlit valleys (+15°C) and sub-zero predawn passes (-15°C). Comfort and hypothermia prevention rely on a disciplined 4-layer alpine system.',
        'Start with moisture-wicking merino wool (200g/m²) next to skin, add an active grid-fleece midlayer for steep ascents, and carry a breathable GORE-TEX hardshell to seal out ridge winds.',
        'For summit mornings at Kala Patthar or Thorong La Pass, an 800-fill belay down parka and windproof over-mittens are essential. Expedition-grade down parkas and -15°C sleeping bags are available to rent in Thamel.',
      ],
    },
    takeaways: {
      ja: [
        '綿（コットン）製品は厳禁、ベースはメリノウールを徹底',
        '800FPダウンと-15℃対応寝袋はタメル拠点でレンタル可能',
        'ポーター預け荷物はIPPG規定に基づき20kg上限で防水ダッフル管理',
      ],
      en: [
        'Zero cotton next to skin—use 200g/m² merino wool base layers',
        '800FP expedition down & -15°C sleeping bags rentable in Kathmandu',
        'Main duffel packed within the 20kg IPPG porter safety limit',
      ],
    },
    ctaPath: '/trek/everest-base-camp-kala-patthar',
    ctaLabel: { ja: '装備チェックリストを見る', en: 'Open Full Packing Checklist' },
  },
};

export const TrekkingJournalSection: React.FC<{ cmsPosts?: JournalPostRecord[] }> = ({
  cmsPosts,
}) => {
  const { locale, t, lt } = useLocale();
  const [fallbackArticles, setFallbackArticles] = useState<JournalArticle[]>([]);
  const [imageOverrides, setImageOverrides] = useState<Record<string, string>>({});
  const [activeArticle, setActiveArticle] = useState<
    (JournalArticle & { slug?: string; bodyEn?: string; bodyJa?: string; relatedExpeditionSlug?: string }) | null
  >(null);
  const [activeIndex, setActiveIndex] = useState<number>(0);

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

  useEffect(() => {
    if (!activeArticle) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveArticle(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeArticle]);

  const activeGuide = activeArticle
    ? (FIELD_GUIDE_CONTENT[activeArticle.id] ??
      Object.values(FIELD_GUIDE_CONTENT)[activeIndex] ??
      FIELD_GUIDE_CONTENT['journal-acclim'])
    : null;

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
              onClick={() => {
                setActiveArticle({ ...art, imageUrl: imgUrl });
                setActiveIndex(idx);
              }}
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

      {/* Editorial Field Guide Reader Modal */}
      {activeArticle && activeGuide && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B111E]/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={lt(activeArticle.title)}
        >
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-200 bg-white text-[#0F1B2E] shadow-2xl">
            <div className="relative h-52 w-full overflow-hidden bg-[#0E1729] sm:h-64">
              {isCustomPhotoUrl(activeArticle.imageUrl) ? (
                <img
                  src={resolveMediaUrl(activeArticle.imageUrl)}
                  alt={lt(activeArticle.title)}
                  onError={handleImageError}
                  className="h-full w-full object-cover"
                />
              ) : (
                <PhotoPlaceholderFrame title={lt(activeArticle.title)} />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E1729]/85 via-[#0E1729]/25 to-transparent" />
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Close field guide"
                className="absolute right-4 top-4 rounded-md border border-white/20 bg-[#0E1729]/75 p-2 text-white backdrop-blur-md transition-colors hover:bg-[#D9381E]"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="absolute bottom-4 left-6 right-6">
                <div className="inline-flex items-center gap-2 rounded-md bg-[#0E1729]/80 px-2.5 py-1 text-xs font-semibold tracking-wider text-[#E6B85C] backdrop-blur-md">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>{lt(CATEGORY_TAGS[activeIndex] ?? activeArticle.tag)}</span>
                  <span className="text-white/40">·</span>
                  <span className="text-white">{activeArticle.readTime}</span>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <h3
                className={`text-2xl font-semibold leading-snug text-[#0F1B2E] sm:text-3xl ${
                  locale === 'ja' ? 'font-mincho' : 'font-serif'
                }`}
              >
                {lt(activeArticle.title)}
              </h3>

              <div className="mt-5">
                {activeArticle.bodyEn || activeArticle.bodyJa ? (
                  <BlogRichContent
                    rawBody={
                      locale === 'ja'
                        ? activeArticle.bodyJa || activeArticle.bodyEn || ''
                        : activeArticle.bodyEn || activeArticle.bodyJa || ''
                    }
                    headingFontClass={locale === 'ja' ? 'font-mincho' : 'font-serif'}
                  />
                ) : (
                  <div className="space-y-4 text-base leading-[1.7] text-slate-700">
                    {activeGuide.paragraphs[locale].map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6 rounded-lg border border-slate-200/80 bg-[#F8FAFC] p-5">
                <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
                  {locale === 'ja' ? '重要ポイント' : 'Key Field Takeaways'}
                </div>
                <ul className="mt-3 space-y-2.5">
                  {activeGuide.takeaways[locale].map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-[15px] text-[#0F1B2E]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D9381E]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="rounded-md border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {locale === 'ja' ? '閉じる' : 'Close Guide'}
                </button>
                <Link
                  to={
                    activeArticle.relatedExpeditionSlug
                      ? `/trek/${activeArticle.relatedExpeditionSlug}`
                      : activeGuide.ctaPath
                  }
                  onClick={() => setActiveArticle(null)}
                  className="inline-flex items-center gap-2 rounded-md bg-[#D9381E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                >
                  <span>
                    {activeArticle.relatedExpeditionSlug
                      ? locale === 'ja'
                        ? '関連コースを見る'
                        : 'View Related Expedition'
                      : lt(activeGuide.ctaLabel)}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
