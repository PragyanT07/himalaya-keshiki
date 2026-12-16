import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Palette,
  Search,
  Share2,
  Check,
  X,
} from 'lucide-react';
import { useCurator } from '../context/CuratorContext';
import { useLocale } from '../context/LocaleContext';
import { EditableImageSlot } from '../components/EditableImageSlot';
import { EditableTextSlot } from '../components/EditableTextSlot';
import { PhotoPlaceholderFrame } from '../components/PhotoPlaceholderFrame';
import {
  fetchExpeditions,
  fetchJournalArticles,
  fetchSiteContent,
  resolveMediaUrl,
} from '../services/api';
import type { Expedition, JournalPostRecord } from '../types/api';
import { mergeBlogTheme, type BlogThemeConfig } from '../types/blog';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { BlogRichContent } from '../utils/blogContent';
import { useDocumentHead } from '../utils/seo';

interface DisplayBlogPost {
  id: string;
  slug: string;
  category: string;
  titleEn: string;
  titleJa: string;
  excerptEn: string;
  excerptJa: string;
  bodyEn: string;
  bodyJa: string;
  readTime: string;
  heroImage: string;
  relatedExpeditionSlug?: string | null;
}

export const BlogPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();
  const { locale, lt } = useLocale();
  const { isAuthenticated, sessionSource } = useCurator();

  const [theme, setTheme] = useState<BlogThemeConfig>(() => mergeBlogTheme(null));
  const [rawThemeSection, setRawThemeSection] = useState<Record<string, unknown>>({});
  const [posts, setPosts] = useState<DisplayBlogPost[]>([]);
  const [expeditions, setExpeditions] = useState<Expedition[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [siteRes, fallbackArts, expList] = await Promise.all([
        fetchSiteContent().catch(() => null),
        fetchJournalArticles().catch(() => []),
        fetchExpeditions().catch(() => []),
      ]);

      setExpeditions(expList);

      const themeData = siteRes?.sections?.blog_theme ?? null;
      if (themeData) {
        setRawThemeSection(themeData);
        setTheme(mergeBlogTheme(themeData));
      }

      const cmsPosts: JournalPostRecord[] = siteRes?.journalPosts ?? [];
      if (cmsPosts.length > 0) {
        setPosts(
          cmsPosts.map((p) => ({
            id: p.id,
            slug: p.slug,
            category: p.category,
            titleEn: p.titleEn,
            titleJa: p.titleJa || p.titleEn,
            excerptEn: p.excerptEn,
            excerptJa: p.excerptJa || p.excerptEn,
            bodyEn: p.bodyEn,
            bodyJa: p.bodyJa || p.bodyEn,
            readTime: p.readTime,
            heroImage: p.heroImage,
            relatedExpeditionSlug: p.relatedExpeditionSlug,
          })),
        );
      } else {
        setPosts(
          fallbackArts.map((a) => ({
            id: a.id,
            slug: a.id,
            category: locale === 'ja' ? a.tag.ja : a.tag.en,
            titleEn: a.title.en,
            titleJa: a.title.ja,
            excerptEn: a.excerpt.en,
            excerptJa: a.excerpt.ja,
            bodyEn: a.excerpt.en,
            bodyJa: a.excerpt.ja,
            readTime: a.readTime,
            heroImage: a.imageUrl,
            relatedExpeditionSlug: null,
          })),
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    const onThemeOrContentUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ key: string; data: Record<string, unknown> }>).detail;
      if (detail?.key === 'blog_theme' && detail.data) {
        setRawThemeSection(detail.data);
        setTheme(mergeBlogTheme(detail.data));
      }
    };
    window.addEventListener('hk-site-content-updated', onThemeOrContentUpdated);
    return () => window.removeEventListener('hk-site-content-updated', onThemeOrContentUpdated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activePost = useMemo(() => {
    if (!slug) return null;
    return posts.find((p) => p.slug === slug || p.id === slug) ?? null;
  }, [posts, slug]);

  useDocumentHead(
    activePost
      ? `${locale === 'ja' ? activePost.titleJa : activePost.titleEn} | Himalaya Keshiki Blog`
      : `${locale === 'ja' ? theme.titleJa : theme.titleEn} | Himalaya Keshiki`,
    activePost
      ? locale === 'ja'
        ? activePost.excerptJa
        : activePost.excerptEn
      : locale === 'ja'
        ? theme.subtitleJa
        : theme.subtitleEn,
    activePost
      ? {
          canonicalPath: `/blog/${activePost.slug}`,
          ogType: 'article',
          imageUrl: activePost.heroImage,
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: locale === 'ja' ? activePost.titleJa : activePost.titleEn,
            description: locale === 'ja' ? activePost.excerptJa : activePost.excerptEn,
            url: `https://himalayakeshiki.com/blog/${activePost.slug}`,
            publisher: {
              '@type': 'Organization',
              name: 'Himalaya Keshiki',
            },
          },
        }
      : { canonicalPath: '/blog', ogType: 'website' },
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of posts) {
      if (p.category) set.add(p.category);
    }
    return ['ALL', ...Array.from(set)];
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((p) => {
      if (selectedCategory !== 'ALL' && p.category !== selectedCategory) return false;
      if (!q) return true;
      const hay = `${p.titleEn} ${p.titleJa} ${p.excerptEn} ${p.excerptJa} ${p.category}`.toLowerCase();
      return hay.includes(q);
    });
  }, [posts, selectedCategory, searchQuery]);

  const featuredPost = useMemo(() => {
    if (filteredPosts.length === 0) return null;
    if (theme.featuredSlug) {
      const match = filteredPosts.find((p) => p.slug === theme.featuredSlug);
      if (match) return match;
    }
    return filteredPosts[0];
  }, [filteredPosts, theme.featuredSlug]);

  const remainingPosts = useMemo(() => {
    if (!featuredPost) return filteredPosts;
    return filteredPosts.filter((p) => p.id !== featuredPost.id);
  }, [filteredPosts, featuredPost]);

  const headingFontClass =
    theme.fontStyle === 'mincho'
      ? 'font-mincho'
      : theme.fontStyle === 'sans'
        ? 'font-sans'
        : 'font-serif';

  const radiusClass =
    theme.cardRadius === 'sharp'
      ? 'rounded-sm'
      : theme.cardRadius === 'soft'
        ? 'rounded-2xl'
        : 'rounded-lg';

  const isDarkPage =
    theme.pageBgColor.toLowerCase().startsWith('#0') ||
    theme.pageBgColor.toLowerCase().startsWith('#1');

  const subtleBorderClass = isDarkPage ? 'border-white/12' : 'border-slate-200/85';
  const mutedTextClass = isDarkPage ? 'text-slate-300' : 'text-slate-600';

  const handleCopyShare = (targetSlug: string) => {
    const url = `${window.location.origin}/blog/${targetSlug}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedSlug(targetSlug);
    window.setTimeout(() => setCopiedSlug(null), 2000);
  };

  if (slug && !loading && !activePost) {
    return (
      <main
        className="min-h-[70vh] px-4 py-24"
        style={{ backgroundColor: theme.pageBgColor, color: theme.textColor }}
      >
        <div
          className={`mx-auto max-w-xl border p-10 text-center shadow-sm ${radiusClass} ${subtleBorderClass}`}
          style={{ backgroundColor: theme.cardBgColor }}
        >
          <div
            className="text-xs font-semibold uppercase tracking-[0.18em]"
            style={{ color: theme.accentColor }}
          >
            404 · ARTICLE NOT FOUND
          </div>
          <h1 className={`mt-2 text-3xl font-medium ${headingFontClass}`}>
            {locale === 'ja' ? '記事が見つかりませんでした' : 'Journal Article Not Found'}
          </h1>
          <Link
            to="/blog"
            className="mt-6 inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: theme.accentColor }}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{locale === 'ja' ? 'ブログ一覧へ戻る' : 'Back to All Articles'}</span>
          </Link>
        </div>
      </main>
    );
  }

  // Single Article Detail View
  if (activePost) {
    const relatedExp = activePost.relatedExpeditionSlug
      ? expeditions.find((e) => e.slug === activePost.relatedExpeditionSlug)
      : undefined;
    const rawArticleBody = locale === 'ja' ? activePost.bodyJa : activePost.bodyEn;

    return (
      <main
        className="min-h-screen pb-24"
        style={{ backgroundColor: theme.pageBgColor, color: theme.textColor }}
      >
        {/* Hero Banner */}
        <section
          className="relative overflow-hidden py-16 text-white sm:py-20"
          style={{ backgroundColor: theme.heroBgColor }}
        >
          {isCustomPhotoUrl(activePost.heroImage) && (
            <img
              src={resolveMediaUrl(activePost.heroImage)}
              alt={locale === 'ja' ? activePost.titleJa : activePost.titleEn}
              onError={handleImageError}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
            />
          )}
          <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                to="/blog"
                className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md hover:bg-white/20"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{locale === 'ja' ? 'ブログ一覧へ' : 'Back to Blog'}</span>
              </Link>
              <button
                type="button"
                onClick={() => handleCopyShare(activePost.slug)}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md hover:bg-white/20"
              >
                {copiedSlug === activePost.slug ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Share2 className="h-3.5 w-3.5" />
                )}
                <span>{copiedSlug === activePost.slug ? 'Link Copied' : 'Share'}</span>
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em]">
              <span style={{ color: theme.secondaryAccent }}>{activePost.category}</span>
              {theme.showReadTime && (
                <>
                  <span className="text-white/35">·</span>
                  <span className="inline-flex items-center gap-1 text-slate-300">
                    <Clock className="h-3.5 w-3.5" />
                    {activePost.readTime}
                  </span>
                </>
              )}
            </div>

            <h1
              className={`mt-3 font-medium leading-[1.15] text-white ${headingFontClass}`}
              style={{ fontSize: 'clamp(2rem, 4vw, 3.4rem)' }}
            >
              {locale === 'ja' ? activePost.titleJa : activePost.titleEn}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200/90">
              {locale === 'ja' ? activePost.excerptJa : activePost.excerptEn}
            </p>
          </div>
        </section>

        {/* Article Body */}
        <article className="mx-auto -mt-8 max-w-4xl px-4 sm:px-8">
          <div
            className={`relative z-20 overflow-hidden border shadow-xl ${radiusClass} ${subtleBorderClass}`}
            style={{ backgroundColor: theme.cardBgColor }}
          >
            <EditableImageSlot
              label={`Blog Cover · ${activePost.titleEn}`}
              targetType="journal_post"
              targetId={activePost.id}
              slotKind="hero"
              currentUrl={activePost.heroImage}
              badgePosition="top-right"
              onUpdated={(res) => {
                const nextUrl = res.heroImage;
                if (typeof nextUrl === 'string') {
                  setPosts((prev) =>
                    prev.map((p) => (p.id === activePost.id ? { ...p, heroImage: nextUrl } : p)),
                  );
                }
              }}
            >
              <div className="h-64 w-full overflow-hidden bg-[#0E1729] sm:h-96">
                {isCustomPhotoUrl(activePost.heroImage) ? (
                  <img
                    src={resolveMediaUrl(activePost.heroImage)}
                    alt={locale === 'ja' ? activePost.titleJa : activePost.titleEn}
                    onError={handleImageError}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <PhotoPlaceholderFrame
                    title={locale === 'ja' ? activePost.titleJa : activePost.titleEn}
                  />
                )}
              </div>
            </EditableImageSlot>

            <div className="space-y-5 p-6 sm:p-10">
              <BlogRichContent rawBody={rawArticleBody} headingFontClass={headingFontClass} />

              {relatedExp && (
                <div
                  className={`mt-8 flex flex-wrap items-center justify-between gap-4 border p-5 ${radiusClass} ${subtleBorderClass}`}
                  style={{ backgroundColor: theme.pageBgColor }}
                >
                  <div>
                    <div
                      className="text-xs font-semibold uppercase tracking-wider"
                      style={{ color: theme.accentColor }}
                    >
                      {locale === 'ja' ? '関連遠征ドシエ' : 'Related Expedition Dossier'}
                    </div>
                    <div className={`mt-1 text-xl font-semibold ${headingFontClass}`}>
                      {lt(relatedExp.title)}
                    </div>
                    <div className={`mt-0.5 text-xs ${mutedTextClass}`}>
                      {relatedExp.maxAltitudeM.toLocaleString()}m · {relatedExp.durationDays}{' '}
                      {locale === 'ja' ? '日間' : 'Days'}
                    </div>
                  </div>
                  <Link
                    to={`/trek/${relatedExp.slug}`}
                    className="inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: theme.accentColor }}
                  >
                    <span>{locale === 'ja' ? '詳細を見る' : 'Explore Dossier'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </article>
      </main>
    );
  }

  // Blog Index Page
  return (
    <main
      className="min-h-screen pb-24"
      style={{ backgroundColor: theme.pageBgColor, color: theme.textColor }}
    >
      {/* Customizable Blog Hero */}
      <section
        className="relative overflow-hidden py-16 text-white sm:py-24"
        style={{ backgroundColor: theme.heroBgColor }}
      >
        {isCustomPhotoUrl(theme.heroImage) && (
          <img
            src={resolveMediaUrl(theme.heroImage)}
            alt={locale === 'ja' ? theme.titleJa : theme.titleEn}
            onError={handleImageError}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
          />
        )}
        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <EditableTextSlot
                label="Blog Header Copy"
                sectionKey="blog_theme"
                existingData={rawThemeSection}
                fields={[
                  { key: 'eyebrowEn', label: 'Eyebrow (EN)', value: theme.eyebrowEn },
                  { key: 'titleEn', label: 'Title (EN)', value: theme.titleEn },
                  { key: 'subtitleEn', label: 'Subtitle (EN)', value: theme.subtitleEn, multiline: true },
                  { key: 'eyebrowJa', label: 'Eyebrow (JA)', value: theme.eyebrowJa },
                  { key: 'titleJa', label: 'Title (JA)', value: theme.titleJa },
                  { key: 'subtitleJa', label: 'Subtitle (JA)', value: theme.subtitleJa, multiline: true },
                ]}
              >
                <div
                  className="text-xs font-semibold uppercase tracking-[0.2em]"
                  style={{ color: theme.secondaryAccent }}
                >
                  {locale === 'ja' ? theme.eyebrowJa : theme.eyebrowEn}
                </div>
                <h1
                  className={`mt-3 font-medium leading-[1.12] text-white ${headingFontClass}`}
                  style={{ fontSize: 'clamp(2.25rem, 4.5vw, 3.9rem)' }}
                >
                  {locale === 'ja' ? theme.titleJa : theme.titleEn}
                </h1>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200/90">
                  {locale === 'ja' ? theme.subtitleJa : theme.subtitleEn}
                </p>
              </EditableTextSlot>
            </div>

            {isAuthenticated && (
              <Link
                to={sessionSource === 'dev' ? '/dev-studio' : '/thamel-dispatch'}
                className="inline-flex items-center gap-2 rounded-md border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
              >
                <Palette className="h-4 w-4 text-[#E6B85C]" />
                <span>Customize Blog in Admin</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      {(theme.showSearch || theme.showCategoryFilter) && (
        <section className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-8">
          <div
            className={`flex flex-col justify-between gap-4 border p-4 shadow-sm lg:flex-row lg:items-center ${radiusClass} ${subtleBorderClass}`}
            style={{ backgroundColor: theme.cardBgColor }}
          >
            {theme.showCategoryFilter && (
              <div className="flex flex-wrap items-center gap-1.5">
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className="rounded-md px-3.5 py-2 text-xs font-semibold transition-colors"
                      style={
                        active
                          ? { backgroundColor: theme.accentColor, color: '#FFFFFF' }
                          : undefined
                      }
                    >
                      {cat === 'ALL' ? (locale === 'ja' ? 'すべて' : 'All Posts') : cat}
                    </button>
                  );
                })}
              </div>
            )}

            {theme.showSearch && (
              <div className={`flex items-center gap-2 border px-3 py-2 ${radiusClass} ${subtleBorderClass}`}>
                <Search className="h-4 w-4 opacity-50" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={locale === 'ja' ? '記事を検索...' : 'Search blog articles...'}
                  className="w-full bg-transparent text-sm focus:outline-none sm:w-64"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear blog search"
                    className="opacity-60 hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Blog Content */}
      <section className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-8">
        {loading ? (
          <div className="py-20 text-center text-sm opacity-70">
            {locale === 'ja' ? '記事を読み込み中...' : 'Loading journal dispatches...'}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div
            className={`border p-12 text-center ${radiusClass} ${subtleBorderClass}`}
            style={{ backgroundColor: theme.cardBgColor }}
          >
            <BookOpen className="mx-auto h-8 w-8 opacity-40" />
            <h2 className={`mt-3 text-2xl font-medium ${headingFontClass}`}>
              {locale === 'ja' ? '記事が見つかりませんでした' : 'No Blog Posts Found'}
            </h2>
            <p className={`mt-2 text-sm ${mutedTextClass}`}>
              {locale === 'ja'
                ? '検索条件を変更するか、管理画面から新しい記事を公開してください。'
                : 'Try clearing filters or publish a new post from Kathmandu Dispatch.'}
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Featured Lead Article */}
            {featuredPost && (
              <article
                onClick={() => navigate(`/blog/${featuredPost.slug}`)}
                className={`group grid cursor-pointer grid-cols-1 overflow-hidden border shadow-md transition-all hover:shadow-xl lg:grid-cols-12 ${radiusClass} ${subtleBorderClass}`}
                style={{ backgroundColor: theme.cardBgColor }}
              >
                <div className="relative min-h-[280px] overflow-hidden bg-[#0E1729] lg:col-span-7">
                  <EditableImageSlot
                    label={`Featured Blog · ${featuredPost.titleEn}`}
                    targetType="journal_post"
                    targetId={featuredPost.id}
                    slotKind="hero"
                    currentUrl={featuredPost.heroImage}
                    badgePosition="top-right"
                    onUpdated={(res) => {
                      const nextUrl = res.heroImage;
                      if (typeof nextUrl === 'string') {
                        setPosts((prev) =>
                          prev.map((p) =>
                            p.id === featuredPost.id ? { ...p, heroImage: nextUrl } : p,
                          ),
                        );
                      }
                    }}
                  >
                    <div className="h-full min-h-[280px] w-full">
                      {isCustomPhotoUrl(featuredPost.heroImage) ? (
                        <img
                          src={resolveMediaUrl(featuredPost.heroImage)}
                          alt={locale === 'ja' ? featuredPost.titleJa : featuredPost.titleEn}
                          onError={handleImageError}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <PhotoPlaceholderFrame
                          title={locale === 'ja' ? featuredPost.titleJa : featuredPost.titleEn}
                        />
                      )}
                    </div>
                  </EditableImageSlot>
                </div>

                <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em]">
                      <span style={{ color: theme.accentColor }}>FEATURED</span>
                      <span className="opacity-30">·</span>
                      <span style={{ color: theme.secondaryAccent }}>{featuredPost.category}</span>
                    </div>
                    <h2
                      className={`mt-3 text-2xl font-medium leading-snug sm:text-3xl ${headingFontClass}`}
                    >
                      {locale === 'ja' ? featuredPost.titleJa : featuredPost.titleEn}
                    </h2>
                    <p className={`mt-3 text-base leading-relaxed ${mutedTextClass}`}>
                      {locale === 'ja' ? featuredPost.excerptJa : featuredPost.excerptEn}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-200/40 pt-4">
                    {theme.showReadTime ? (
                      <span className={`inline-flex items-center gap-1.5 text-xs ${mutedTextClass}`}>
                        <Clock className="h-3.5 w-3.5" />
                        {featuredPost.readTime}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span
                      className="inline-flex items-center gap-1.5 text-sm font-semibold"
                      style={{ color: theme.accentColor }}
                    >
                      <span>{locale === 'ja' ? '記事を読む' : 'Read Article'}</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </div>
              </article>
            )}

            {/* Remaining Articles in Selected Layout Style */}
            {remainingPosts.length > 0 && (
              <div
                className={
                  theme.layoutStyle === 'minimal-list'
                    ? 'space-y-4'
                    : theme.layoutStyle === 'magazine-split'
                      ? 'grid grid-cols-1 gap-7 md:grid-cols-2'
                      : 'grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3'
                }
              >
                {remainingPosts.map((post) =>
                  theme.layoutStyle === 'minimal-list' ? (
                    <article
                      key={post.id}
                      onClick={() => navigate(`/blog/${post.slug}`)}
                      className={`group flex cursor-pointer flex-col justify-between gap-4 border p-6 transition-all hover:shadow-md sm:flex-row sm:items-center ${radiusClass} ${subtleBorderClass}`}
                      style={{ backgroundColor: theme.cardBgColor }}
                    >
                      <div className="max-w-3xl">
                        <div
                          className="text-xs font-semibold uppercase tracking-[0.14em]"
                          style={{ color: theme.secondaryAccent }}
                        >
                          {post.category}
                          {theme.showReadTime ? ` · ${post.readTime}` : ''}
                        </div>
                        <h3 className={`mt-1.5 text-2xl font-medium ${headingFontClass}`}>
                          {locale === 'ja' ? post.titleJa : post.titleEn}
                        </h3>
                        <p className={`mt-1.5 line-clamp-2 text-sm ${mutedTextClass}`}>
                          {locale === 'ja' ? post.excerptJa : post.excerptEn}
                        </p>
                      </div>
                      <span
                        className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold"
                        style={{ color: theme.accentColor }}
                      >
                        <span>{locale === 'ja' ? '読む' : 'Read'}</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </span>
                    </article>
                  ) : (
                    <article
                      key={post.id}
                      onClick={() => navigate(`/blog/${post.slug}`)}
                      className={`group flex cursor-pointer flex-col overflow-hidden border shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${radiusClass} ${subtleBorderClass}`}
                      style={{ backgroundColor: theme.cardBgColor }}
                    >
                      <div className="relative h-52 overflow-hidden bg-[#0E1729]">
                        <EditableImageSlot
                          label={`Blog Card · ${post.titleEn}`}
                          targetType="journal_post"
                          targetId={post.id}
                          slotKind="card"
                          currentUrl={post.heroImage}
                          badgePosition="top-right"
                          onUpdated={(res) => {
                            const nextUrl = res.heroImage;
                            if (typeof nextUrl === 'string') {
                              setPosts((prev) =>
                                prev.map((p) =>
                                  p.id === post.id ? { ...p, heroImage: nextUrl } : p,
                                ),
                              );
                            }
                          }}
                        >
                          <div className="h-52 w-full">
                            {isCustomPhotoUrl(post.heroImage) ? (
                              <img
                                src={resolveMediaUrl(post.heroImage)}
                                alt={locale === 'ja' ? post.titleJa : post.titleEn}
                                onError={handleImageError}
                                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                              />
                            ) : (
                              <PhotoPlaceholderFrame
                                title={locale === 'ja' ? post.titleJa : post.titleEn}
                              />
                            )}
                          </div>
                        </EditableImageSlot>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-6">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-[0.14em]">
                            <span style={{ color: theme.secondaryAccent }}>{post.category}</span>
                            {theme.showReadTime && (
                              <span className={mutedTextClass}>{post.readTime}</span>
                            )}
                          </div>
                          <h3
                            className={`mt-2.5 text-xl font-medium leading-snug ${headingFontClass}`}
                          >
                            {locale === 'ja' ? post.titleJa : post.titleEn}
                          </h3>
                          <p className={`mt-2 line-clamp-3 text-sm leading-relaxed ${mutedTextClass}`}>
                            {locale === 'ja' ? post.excerptJa : post.excerptEn}
                          </p>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-slate-200/40 pt-3.5 text-sm font-semibold">
                          <span style={{ color: theme.accentColor }}>
                            {locale === 'ja' ? '記事を読む' : 'Read Article'}
                          </span>
                          <ArrowRight
                            className="h-4 w-4 transition-transform group-hover:translate-x-1"
                            style={{ color: theme.accentColor }}
                          />
                        </div>
                      </div>
                    </article>
                  ),
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
};
