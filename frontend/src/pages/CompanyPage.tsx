import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Award, Camera, Check, ChevronRight, Download, ExternalLink, FileText, FolderOpen, Home, X } from 'lucide-react';
import { EditableImageSlot } from '../components/EditableImageSlot';
import { EditableTextSlot } from '../components/EditableTextSlot';
import { PhotoPlaceholderFrame } from '../components/PhotoPlaceholderFrame';
import { useLocale } from '../context/LocaleContext';
import { COMPANY_PAGES } from '../data/companyPagesData';
import { fetchSiteContent, resolveMediaUrl, type LegalDocumentItem } from '../services/api';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { useDocumentHead } from '../utils/seo';

interface LeaderGalleryItem {
  id: string;
  url: string;
  captionEn: string;
  captionJa: string;
}

export const CompanyPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const { locale, lt } = useLocale();

  const normalizedSlug = slug === 'our-team' ? 'about-me' : slug;
  const page = COMPANY_PAGES.find((p) => p.slug === normalizedSlug) ?? COMPANY_PAGES[0];
  const sectionKey = `company_${page.slug}`;

  const [sectionData, setSectionData] = useState<Record<string, unknown>>({});
  const [legalDocs, setLegalDocs] = useState<LegalDocumentItem[]>([]);
  const [lightboxPhoto, setLightboxPhoto] = useState<LeaderGalleryItem | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fetchSiteContent()
      .then((res) => {
        const found = res?.sections?.[sectionKey];
        setSectionData(found && typeof found === 'object' ? found : {});
        const docsSection = res?.sections?.legal_documents;
        const rawDocs =
          docsSection && typeof docsSection === 'object' && Array.isArray((docsSection as { documents?: unknown }).documents)
            ? ((docsSection as { documents: LegalDocumentItem[] }).documents)
            : [];
        setLegalDocs(rawDocs);
      })
      .catch(() => {
        setSectionData({});
        setLegalDocs([]);
      });

    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ key: string; data: Record<string, unknown> }>).detail;
      if (detail?.key === sectionKey && detail.data) {
        setSectionData(detail.data);
      }
      if (detail?.key === 'legal_documents' && detail.data) {
        const rawDocs = Array.isArray((detail.data as { documents?: unknown }).documents)
          ? ((detail.data as { documents: LegalDocumentItem[] }).documents)
          : [];
        setLegalDocs(rawDocs);
      }
    };
    window.addEventListener('hk-site-content-updated', onUpdated);
    return () => window.removeEventListener('hk-site-content-updated', onUpdated);
  }, [sectionKey]);

  const cmsStr = (key: string, fallback: string) =>
    typeof sectionData[key] === 'string' && (sectionData[key] as string).trim()
      ? (sectionData[key] as string)
      : fallback;

  const displayTitle =
    locale === 'ja' ? cmsStr('titleJa', page.title.ja) : cmsStr('titleEn', page.title.en);
  const displaySubtitle =
    locale === 'ja' ? cmsStr('subtitleJa', page.subtitle.ja) : cmsStr('subtitleEn', page.subtitle.en);
  const displayEyebrow =
    locale === 'ja' ? cmsStr('eyebrowJa', page.eyebrow.ja) : cmsStr('eyebrowEn', page.eyebrow.en);

  useDocumentHead(`${displayTitle} | Himalaya Keshiki`, displaySubtitle);

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-24 text-[#0F1B2E]">
      {/* Dark Alpine Header */}
      <section className="bg-[#0E1729] py-14 text-white sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <Link to="/" className="inline-flex items-center gap-1 hover:text-[#E6B85C]">
              <Home className="h-3.5 w-3.5" />
              <span>{locale === 'ja' ? 'ホーム' : 'Home'}</span>
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-slate-400">{locale === 'ja' ? '案内所について' : 'Company'}</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-[#E6B85C]">{lt(page.navTitle)}</span>
          </div>

          <EditableTextSlot
            label={`Company Page · ${page.navTitle.en}`}
            sectionKey={sectionKey}
            existingData={sectionData}
            fields={[
              { key: 'eyebrowEn', label: 'Eyebrow (EN)', value: cmsStr('eyebrowEn', page.eyebrow.en) },
              { key: 'titleEn', label: 'Title (EN)', value: cmsStr('titleEn', page.title.en) },
              { key: 'subtitleEn', label: 'Subtitle (EN)', value: cmsStr('subtitleEn', page.subtitle.en), multiline: true },
              { key: 'eyebrowJa', label: 'Eyebrow (JA)', value: cmsStr('eyebrowJa', page.eyebrow.ja) },
              { key: 'titleJa', label: 'Title (JA)', value: cmsStr('titleJa', page.title.ja) },
              { key: 'subtitleJa', label: 'Subtitle (JA)', value: cmsStr('subtitleJa', page.subtitle.ja), multiline: true },
            ]}
          >
            <div className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-[#E6B85C]">
              {displayEyebrow}
            </div>
            <h1
              className={`mt-2 max-w-4xl font-medium leading-[1.15] text-white ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
              style={{ fontSize: 'clamp(2.15rem, 4.2vw, 3.6rem)' }}
            >
              {displayTitle}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200/90 sm:text-[17px]">
              {displaySubtitle}
            </p>
          </EditableTextSlot>
        </div>
      </section>

      {/* Main Content + Directory Sidebar */}
      <div className="mx-auto mt-10 grid max-w-[1440px] grid-cols-1 gap-8 px-4 sm:px-8 lg:grid-cols-12">
        {/* Editorial Content */}
        <article className="space-y-8 lg:col-span-8">
          {page.slug === 'about-me' && (() => {
            const leaderPhoto = typeof sectionData.leaderPhoto === 'string' ? sectionData.leaderPhoto : '';
            const leaderName = cmsStr('leaderName', 'Keshiki');
            const leaderRole =
              locale === 'ja'
                ? cmsStr('leaderRoleJa', 'NMA公認 専任リードガイド · ヒマラヤ景色代表')
                : cmsStr('leaderRoleEn', 'NMA-Certified Lead Expedition Guide · Himalaya Keshiki');
            const leaderExperience =
              locale === 'ja'
                ? cmsStr('leaderExpJa', 'エベレスト・アンナプルナ・マナスル・ランタン・ムスタン担当')
                : cmsStr('leaderExpEn', 'Everest · Annapurna · Manaslu · Langtang · Upper Mustang');

            return (
              <section className="rounded-lg border border-slate-200/85 bg-white p-6 shadow-[0_4px_20px_rgba(15,27,46,0.04)] sm:p-8">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                  <div className="w-full shrink-0 sm:w-48">
                    <EditableImageSlot
                      label="Leader Portrait (About Me)"
                      targetType="site_section"
                      targetId="company_about-me"
                      fieldKey="leaderPhoto"
                      slotKind="avatar"
                      currentUrl={leaderPhoto}
                      badgePosition="top-right"
                      onUpdated={(res) => {
                        if (res.data && typeof res.data === 'object') {
                          setSectionData(res.data as Record<string, unknown>);
                        }
                      }}
                    >
                      <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-slate-200 bg-[#0E1729]">
                        {isCustomPhotoUrl(leaderPhoto) ? (
                          <img
                            src={resolveMediaUrl(leaderPhoto)}
                            alt={leaderName}
                            onError={handleImageError}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <PhotoPlaceholderFrame title={leaderName} compact />
                        )}
                      </div>
                    </EditableImageSlot>
                  </div>

                  <div className="flex-1 space-y-2.5">
                    <div className="inline-flex items-center gap-1.5 rounded-md border border-[#D9381E]/25 bg-[#FDF2F0] px-2.5 py-1 text-xs font-semibold text-[#D9381E]">
                      <Award className="h-3.5 w-3.5" />
                      <span>NMA &amp; WFR Certified Leader</span>
                    </div>
                    <h2 className="text-2xl font-bold text-[#0F1B2E] sm:text-3xl">{leaderName}</h2>
                    <div className="text-sm font-semibold text-[#9A6B16]">{leaderRole}</div>
                    <p className="text-sm leading-relaxed text-slate-600">{leaderExperience}</p>
                  </div>
                </div>
              </section>
            );
          })()}

          {page.sections.map((sec, idx) => (
            <section
              key={idx}
              className="rounded-lg border border-slate-200/85 bg-white p-7 shadow-[0_4px_20px_rgba(15,27,46,0.04)] sm:p-10"
            >
              <h2
                className={`text-2xl font-medium text-[#0F1B2E] sm:text-3xl ${
                  locale === 'ja' ? 'font-mincho' : 'font-serif'
                }`}
              >
                {lt(sec.heading)}
              </h2>
              <div className="mt-4 space-y-4 text-base leading-[1.8] text-slate-700 sm:text-[17px]">
                {sec.paragraphs[locale].map((para, pIdx) => (
                  <p key={pIdx}>{para}</p>
                ))}
              </div>
              {sec.bullets && sec.bullets[locale].length > 0 && (
                <ul className="mt-6 space-y-3 border-t border-slate-100 pt-6">
                  {sec.bullets[locale].map((b, bIdx) => (
                    <li
                      key={bIdx}
                      className="flex items-start gap-3 text-base leading-relaxed text-[#0F1B2E]"
                    >
                      <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FDF2F0] text-[#D9381E]">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {page.slug === 'about-me' && (() => {
            const rawGallery = Array.isArray(sectionData.leaderGallery)
              ? (sectionData.leaderGallery as LeaderGalleryItem[])
              : [];
            return (
              <section className="rounded-lg border border-slate-200/85 bg-white p-7 shadow-[0_4px_20px_rgba(15,27,46,0.04)] sm:p-10">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
                      {locale === 'ja' ? '遠征アーカイブ写真' : 'EXPEDITION FIELD GALLERY'}
                    </div>
                    <h2 className="mt-1 text-2xl font-medium text-[#0F1B2E] sm:text-3xl">
                      {locale === 'ja' ? 'Keshikiが案内した遠征の記録' : 'Expeditions Led by Keshiki'}
                    </h2>
                  </div>
                  <span className="rounded-md bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-slate-600 tabular-nums">
                    {rawGallery.length} {locale === 'ja' ? '枚' : rawGallery.length === 1 ? 'photo' : 'photos'}
                  </span>
                </div>

                {rawGallery.length === 0 ? (
                  <div className="mt-6 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] px-6 py-10 text-center">
                    <Camera className="h-9 w-9 text-slate-400" />
                    <p className="mt-2.5 text-sm font-semibold text-[#0F1B2E]">
                      {locale === 'ja' ? '遠征写真はまだアップロードされていません' : 'No expedition photos uploaded yet'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {locale === 'ja'
                        ? '管理画面の「About Me リーダー写真」から遠征写真を追加できます。'
                        : 'Admins can upload leader & expedition photos from the Admin Panel.'}
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {rawGallery.map((item) => {
                      const caption =
                        locale === 'ja' ? item.captionJa || item.captionEn : item.captionEn || item.captionJa;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setLightboxPhoto(item)}
                          className="group overflow-hidden rounded-lg border border-slate-200 bg-[#F8FAFC] text-left transition-all hover:-translate-y-0.5 hover:shadow-md"
                        >
                          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0E1729]">
                            <img
                              src={resolveMediaUrl(item.url)}
                              alt={caption || 'Expedition photo'}
                              onError={handleImageError}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>
                          {caption && (
                            <div className="p-3 text-sm font-medium text-[#0F1B2E]">{caption}</div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })()}

          {page.slug === 'legal-documents' && (
            <section className="rounded-lg border border-slate-200/85 bg-white p-7 shadow-[0_4px_20px_rgba(15,27,46,0.04)] sm:p-10">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
                    {locale === 'ja' ? 'アップロード済み書類' : 'Uploaded Certificates & Files'}
                  </div>
                  <h2
                    className={`mt-1 text-2xl font-medium text-[#0F1B2E] sm:text-3xl ${
                      locale === 'ja' ? 'font-mincho' : 'font-serif'
                    }`}
                  >
                    {locale === 'ja' ? '公認ライセンス・登録書類ファイル' : 'Official Registration Files'}
                  </h2>
                </div>
                <span className="rounded-md bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-slate-600 tabular-nums">
                  {legalDocs.length}{' '}
                  {locale === 'ja' ? '件' : legalDocs.length === 1 ? 'file' : 'files'}
                </span>
              </div>

              {legalDocs.length === 0 ? (
                <div className="mt-6 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] px-6 py-12 text-center">
                  <FolderOpen className="h-10 w-10 text-slate-400" />
                  <p className="mt-3 text-base font-semibold text-[#0F1B2E]">
                    {locale === 'ja' ? 'アップロードされたファイルはありません' : 'No files uploaded'}
                  </p>
                  <p className="mt-1 max-w-md text-sm text-slate-500">
                    {locale === 'ja'
                      ? '現在、公開中の登録証・許認可PDFはありません。管理者がアップロードするとここに表示されます。'
                      : 'No official certificates or legal documents have been uploaded by the administrator yet.'}
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-3">
                  {legalDocs.map((doc) => {
                    const resolvedUrl = resolveMediaUrl(doc.url);
                    const isPdf = doc.mimeType === 'application/pdf' || doc.url.toLowerCase().endsWith('.pdf');
                    const sizeLabel =
                      doc.fileSize >= 1024 * 1024
                        ? `${(doc.fileSize / (1024 * 1024)).toFixed(2)} MB`
                        : `${Math.max(1, Math.round(doc.fileSize / 1024))} KB`;
                    const title =
                      locale === 'ja'
                        ? doc.titleJa || doc.titleEn || doc.fileName
                        : doc.titleEn || doc.titleJa || doc.fileName;

                    return (
                      <div
                        key={doc.id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200/90 bg-[#F8FAFC] p-4 transition-colors hover:border-slate-300 hover:bg-white"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[#D9381E]/20 bg-[#FDF2F0] text-[#D9381E]">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-base font-semibold text-[#0F1B2E]">
                              {title}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-semibold uppercase text-slate-700">
                                {isPdf ? 'PDF' : 'IMAGE'}
                              </span>
                              <span className="truncate">{doc.fileName}</span>
                              <span>·</span>
                              <span className="tabular-nums">{sizeLabel}</span>
                              {doc.uploadedAt && (
                                <>
                                  <span>·</span>
                                  <span>{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <a
                            href={resolvedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0F1B2E] transition-colors hover:bg-slate-100"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>{locale === 'ja' ? '開く' : 'View'}</span>
                          </a>
                          <a
                            href={resolvedUrl}
                            download={doc.fileName}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#0E1729] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#D9381E]"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>{locale === 'ja' ? '保存' : 'Download'}</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {page.ctaTo && page.ctaLabel && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200/85 bg-white p-6 shadow-sm">
              <div className="text-base font-medium text-[#0F1B2E]">
                {locale === 'ja'
                  ? 'ヒマラヤ景色タメル案内所 · 24時間対応'
                  : 'Himalaya Keshiki Thamel Dispatch · Kathmandu'}
              </div>
              {page.ctaTo.startsWith('http') ? (
                <a
                  href={page.ctaTo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md bg-[#16A34A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#15803D]"
                >
                  <span>{lt(page.ctaLabel)}</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
              ) : (
                <Link
                  to={page.ctaTo}
                  className="inline-flex items-center gap-2 rounded-md bg-[#D9381E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                >
                  <span>{lt(page.ctaLabel)}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          )}
        </article>

        {/* Company Directory Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-lg border border-slate-200/90 bg-white p-5 shadow-[0_4px_20px_rgba(15,27,46,0.04)]">
            <div className="mb-3 border-b border-slate-100 pb-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
              {locale === 'ja' ? '案内所・規約メニュー' : 'Company Directory'}
            </div>
            <nav className="space-y-1">
              {COMPANY_PAGES.map((item) => {
                const active = item.slug === page.slug;
                return (
                  <Link
                    key={item.slug}
                    to={`/company/${item.slug}`}
                    className={`flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#FDF2F0] font-semibold text-[#D9381E]'
                        : 'text-slate-700 hover:bg-[#F8FAFC] hover:text-[#0F1B2E]'
                    }`}
                  >
                    <span>{lt(item.navTitle)}</span>
                    <ChevronRight className={`h-4 w-4 ${active ? 'text-[#D9381E]' : 'text-slate-400'}`} />
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>
      </div>

      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-lg bg-[#0E1729]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              aria-label="Close photo"
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-md bg-black/60 text-white hover:bg-[#D9381E]"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={resolveMediaUrl(lightboxPhoto.url)}
              alt={lightboxPhoto.captionEn || 'Expedition photo'}
              className="max-h-[78vh] w-full object-contain"
            />
            {(lightboxPhoto.captionEn || lightboxPhoto.captionJa) && (
              <div className="border-t border-white/10 px-5 py-3 text-sm text-white">
                {locale === 'ja'
                  ? lightboxPhoto.captionJa || lightboxPhoto.captionEn
                  : lightboxPhoto.captionEn || lightboxPhoto.captionJa}
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
};
