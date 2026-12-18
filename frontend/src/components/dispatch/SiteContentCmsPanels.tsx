import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  FileText,
  ImagePlus,
  Images,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  createHomeFaq,
  createJournalPost,
  deleteHomeFaq,
  deleteJournalPost,
  deleteMediaFile,
  fetchDispatchSettings,
  resolveMediaUrl,
  updateDispatchSettings,
  updateHomeFaq,
  updateJournalPost,
  updateSiteSection,
  uploadDocumentFiles,
  uploadMediaFiles,
  type LegalDocumentItem,
} from '../../services/api';
import type {
  Expedition,
  HomeFaqRecord,
  JournalPostRecord,
  PhotoAlbumItem,
  SiteSectionRecord,
} from '../../types/api';
import { handleImageError } from '../../utils/media';
import { BlogRichEditor } from './BlogRichEditor';

export const SiteSectionsEditor: React.FC<{
  sections: SiteSectionRecord[];
  onSaved: () => void;
  onToast: (msg: string) => void;
}> = ({ sections, onSaved, onToast }) => {
  const [defaultLocale, setDefaultLocale] = useState<'ja' | 'en'>('ja');
  const [defaultCurrency, setDefaultCurrency] = useState<'JPY' | 'USD'>('JPY');
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    fetchDispatchSettings()
      .then((s) => {
        setDefaultLocale(s.defaultLocale);
        setDefaultCurrency(s.defaultCurrency);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-serif text-xl font-medium text-[#0F1B2E]">
              Site Default Language &amp; Currency (PostgreSQL)
            </h3>
            <p className="text-xs text-slate-500">
              Sets the default language &amp; currency for first-time visitors (stored in Prisma SiteSettings).
            </p>
          </div>
          <button
            type="button"
            disabled={savingSettings}
            onClick={async () => {
              setSavingSettings(true);
              try {
                await updateDispatchSettings({ defaultLocale, defaultCurrency });
                onToast(`Saved site defaults (${defaultLocale.toUpperCase()} / ${defaultCurrency})`);
              } finally {
                setSavingSettings(false);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0E1729] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D9381E] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{savingSettings ? 'Saving...' : 'Save Site Defaults'}</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Default Language
            </label>
            <select
              value={defaultLocale}
              onChange={(e) => setDefaultLocale(e.target.value as 'ja' | 'en')}
              className="mt-1.5 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F1B2E]"
            >
              <option value="ja">日本語 (ja)</option>
              <option value="en">English (en)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Default Currency
            </label>
            <select
              value={defaultCurrency}
              onChange={(e) => setDefaultCurrency(e.target.value as 'JPY' | 'USD')}
              className="mt-1.5 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F1B2E]"
            >
              <option value="JPY">¥ JPY (Japanese Yen)</option>
              <option value="USD">$ USD (US Dollar)</option>
            </select>
          </div>
        </div>
      </div>

      {sections.map((sec) => (
        <SingleSectionForm
          key={sec.key}
          section={sec}
          onSaved={onSaved}
          onToast={onToast}
        />
      ))}
    </div>
  );
};

const SingleSectionForm: React.FC<{
  section: SiteSectionRecord;
  onSaved: () => void;
  onToast: (msg: string) => void;
}> = ({ section, onSaved, onToast }) => {
  const [data, setData] = useState<Record<string, unknown>>(section.data);
  const [saving, setSaving] = useState(false);

  const entries = Object.entries(data);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSiteSection(section.key, data, section.label);
      onSaved();
      onToast(`Saved "${section.label}"`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSave(e)}
      className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <span className="rounded bg-[#0E1729] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#E6B85C]">
            {section.key}
          </span>
          <h3 className="mt-1 font-serif text-xl font-medium text-[#0F1B2E]">
            {section.label}
          </h3>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#D9381E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : 'Save Section'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {entries.map(([field, val]) => {
          const strVal = typeof val === 'string' ? val : JSON.stringify(val);
          const isLong = strVal.length > 90;
          return (
            <div key={field} className={isLong ? 'sm:col-span-2' : ''}>
              <label className="block text-xs font-semibold text-slate-600">
                {field}
              </label>
              {isLong ? (
                <textarea
                  rows={3}
                  value={strVal}
                  onChange={(e) => setData({ ...data, [field]: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F1B2E]"
                />
              ) : (
                <input
                  type="text"
                  value={strVal}
                  onChange={(e) => setData({ ...data, [field]: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F1B2E]"
                />
              )}
            </div>
          );
        })}
      </div>
    </form>
  );
};

export const JournalManagerPanel: React.FC<{
  posts: JournalPostRecord[];
  expeditions: Expedition[];
  onRefresh: () => void;
  onConfirmDelete: (label: string, action: () => Promise<void>) => void;
  onToast: (msg: string) => void;
}> = ({ posts, expeditions, onRefresh, onConfirmDelete, onToast }) => {
  const [creating, setCreating] = useState(false);
  const [titleEn, setTitleEn] = useState('');
  const [titleJa, setTitleJa] = useState('');
  const [category, setCategory] = useState('SAFETY & PHYSIOLOGY');
  const [excerptEn, setExcerptEn] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [relatedSlug, setRelatedSlug] = useState(expeditions[0]?.slug ?? '');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = titleEn
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    await createJournalPost({
      slug: `${slug}-${Date.now().toString(36).slice(-4)}`,
      category,
      titleEn,
      titleJa: titleJa || titleEn,
      excerptEn,
      excerptJa: excerptEn,
      bodyEn,
      bodyJa: bodyEn,
      readTime: '5 MIN READ',
      heroImage:
        'https://images.unsplash.com/photo-1516302752625-fcc3c50ae61f?auto=format&fit=crop&w=1000&q=80',
      relatedExpeditionSlug: relatedSlug || null,
      status: 'PUBLISHED',
      sortOrder: posts.length + 1,
    });
    setCreating(false);
    setTitleEn('');
    setTitleJa('');
    setExcerptEn('');
    setBodyEn('');
    onRefresh();
    onToast('Created new Journal post');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#0F1B2E]">
            Himalayan Journal / Blogs ({posts.length})
          </h2>
          <p className="text-[13px] text-slate-500">
            Renders in Homepage #travel-journal and opens the Field Guide Reader Modal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#D9381E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C]"
        >
          <Plus className="h-4 w-4" />
          <span>New Journal Post</span>
        </button>
      </div>

      {creating && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="space-y-3 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              required
              placeholder="Title (EN)"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              className="rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
            />
            <input
              placeholder="Title (JA)"
              value={titleJa}
              onChange={(e) => setTitleJa(e.target.value)}
              className="rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
            />
          </div>
          <input
            required
            placeholder="Short Excerpt (EN)"
            value={excerptEn}
            onChange={(e) => setExcerptEn(e.target.value)}
            className="w-full rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
          />
          <BlogRichEditor
            value={bodyEn}
            onChange={setBodyEn}
            placeholder="Write article content with headings, custom colors, quotes, and lists..."
            rows={6}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={relatedSlug}
              onChange={(e) => setRelatedSlug(e.target.value)}
              className="rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
            >
              <option value="">No linked expedition</option>
              {expeditions.map((exp) => (
                <option key={exp.id} value={exp.slug}>
                  {exp.title.en}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!titleJa.trim() && titleEn.trim()) setTitleJa(titleEn.trim());
                }}
                className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1B2E] hover:bg-slate-50"
              >
                Copy EN → JA Defaults
              </button>
              <button
                type="submit"
                className="rounded-md bg-[#0E1729] px-5 py-2 text-sm font-semibold text-white hover:bg-[#D9381E]"
              >
                Publish Post
              </button>
            </div>
          </div>
        </form>
      )}

      {posts.map((post) => (
        <JournalPostRow
          key={post.id}
          post={post}
          onRefresh={onRefresh}
          onConfirmDelete={onConfirmDelete}
          onToast={onToast}
        />
      ))}
    </div>
  );
};

const JournalPostRow: React.FC<{
  post: JournalPostRecord;
  onRefresh: () => void;
  onConfirmDelete: (label: string, action: () => Promise<void>) => void;
  onToast: (msg: string) => void;
}> = ({ post, onRefresh, onConfirmDelete, onToast }) => {
  const [titleEn, setTitleEn] = useState(post.titleEn);
  const [titleJa, setTitleJa] = useState(post.titleJa);
  const [excerptEn, setExcerptEn] = useState(post.excerptEn);
  const [bodyEn, setBodyEn] = useState(post.bodyEn);
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>(post.status);

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="rounded bg-[#F4EFE6] px-2 py-0.5 text-xs font-semibold text-[#9A6B16]">
            {post.category}
          </span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'DRAFT' | 'PUBLISHED')}
            className="rounded border border-slate-200 bg-[#F8FAFC] px-2 py-1 text-xs font-semibold"
          >
            <option value="PUBLISHED">PUBLISHED</option>
            <option value="DRAFT">DRAFT</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              await updateJournalPost(post.id, {
                titleEn,
                titleJa,
                excerptEn,
                bodyEn,
                bodyJa: post.bodyJa === post.bodyEn ? bodyEn : post.bodyJa,
                status,
              });
              onRefresh();
              onToast(`Updated "${titleEn}"`);
            }}
            className="inline-flex items-center gap-1 rounded bg-[#0E1729] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#D9381E]"
          >
            <Save className="h-3.5 w-3.5" /> Save
          </button>
          <button
            type="button"
            onClick={() =>
              onConfirmDelete(`Journal Post "${post.titleEn}"`, async () => {
                await deleteJournalPost(post.id);
                onRefresh();
                onToast(`Deleted "${post.titleEn}"`);
              })
            }
            className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          type="text"
          value={titleEn}
          onChange={(e) => setTitleEn(e.target.value)}
          className="rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-semibold"
        />
        <input
          type="text"
          value={titleJa}
          onChange={(e) => setTitleJa(e.target.value)}
          className="rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
        />
      </div>
      <input
        type="text"
        value={excerptEn}
        onChange={(e) => setExcerptEn(e.target.value)}
        className="w-full rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
      />
      <BlogRichEditor
        value={bodyEn}
        onChange={setBodyEn}
        placeholder="Edit article content, heading colors, quotes, and formatting..."
        rows={5}
      />
    </div>
  );
};

export const HomeFaqManagerPanel: React.FC<{
  faqs: HomeFaqRecord[];
  onRefresh: () => void;
  onConfirmDelete: (label: string, action: () => Promise<void>) => void;
  onToast: (msg: string) => void;
}> = ({ faqs, onRefresh, onConfirmDelete, onToast }) => {
  const [creating, setCreating] = useState(false);
  const [qEn, setQEn] = useState('');
  const [qJa, setQJa] = useState('');
  const [aEn, setAEn] = useState('');
  const [aJa, setAJa] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createHomeFaq({
      questionEn: qEn,
      questionJa: qJa || qEn,
      answerEn: aEn,
      answerJa: aJa || aEn,
      sortOrder: faqs.length + 1,
      status: 'PUBLISHED',
    });
    setCreating(false);
    setQEn('');
    setQJa('');
    setAEn('');
    setAJa('');
    onRefresh();
    onToast('Created new Home FAQ');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="font-serif text-2xl font-medium text-[#0F1B2E]">
            Home FAQs ({faqs.length})
          </h2>
          <p className="text-[13px] text-slate-500">
            Renders in Homepage #faqs accordion in English &amp; Japanese.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#D9381E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C]"
        >
          <Plus className="h-4 w-4" />
          <span>New FAQ</span>
        </button>
      </div>

      {creating && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="space-y-3 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Question (EN)"
              value={qEn}
              onChange={(e) => setQEn(e.target.value)}
              className="rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
            />
            <input
              placeholder="Question (JA)"
              value={qJa}
              onChange={(e) => setQJa(e.target.value)}
              className="rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <textarea
              required
              rows={2}
              placeholder="Answer (EN)"
              value={aEn}
              onChange={(e) => setAEn(e.target.value)}
              className="rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Answer (JA)"
              value={aJa}
              onChange={(e) => setAJa(e.target.value)}
              className="rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-md bg-[#0E1729] px-5 py-2 text-sm font-semibold text-white hover:bg-[#D9381E]"
          >
            Save FAQ
          </button>
        </form>
      )}

      {faqs.map((faq) => (
        <HomeFaqRow
          key={faq.id}
          faq={faq}
          onRefresh={onRefresh}
          onConfirmDelete={onConfirmDelete}
          onToast={onToast}
        />
      ))}
    </div>
  );
};

const HomeFaqRow: React.FC<{
  faq: HomeFaqRecord;
  onRefresh: () => void;
  onConfirmDelete: (label: string, action: () => Promise<void>) => void;
  onToast: (msg: string) => void;
}> = ({ faq, onRefresh, onConfirmDelete, onToast }) => {
  const [questionEn, setQuestionEn] = useState(faq.questionEn);
  const [questionJa, setQuestionJa] = useState(faq.questionJa);
  const [answerEn, setAnswerEn] = useState(faq.answerEn);
  const [answerJa, setAnswerJa] = useState(faq.answerJa);
  const [sortOrder, setSortOrder] = useState(faq.sortOrder);

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">Order</span>
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            className="w-16 rounded border border-slate-200 bg-[#F8FAFC] px-2 py-1 text-xs tabular-nums"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              await updateHomeFaq(faq.id, {
                questionEn,
                questionJa,
                answerEn,
                answerJa,
                sortOrder,
              });
              onRefresh();
              onToast('Updated Home FAQ');
            }}
            className="inline-flex items-center gap-1 rounded bg-[#0E1729] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#D9381E]"
          >
            <Save className="h-3.5 w-3.5" /> Save
          </button>
          <button
            type="button"
            onClick={() =>
              onConfirmDelete(`FAQ "${faq.questionEn}"`, async () => {
                await deleteHomeFaq(faq.id);
                onRefresh();
                onToast('Deleted Home FAQ');
              })
            }
            className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          type="text"
          value={questionEn}
          onChange={(e) => setQuestionEn(e.target.value)}
          className="rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-semibold"
        />
        <input
          type="text"
          value={questionJa}
          onChange={(e) => setQuestionJa(e.target.value)}
          className="rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
        />
        <textarea
          rows={2}
          value={answerEn}
          onChange={(e) => setAnswerEn(e.target.value)}
          className="rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
        />
        <textarea
          rows={2}
          value={answerJa}
          onChange={(e) => setAnswerJa(e.target.value)}
          className="rounded border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
        />
      </div>
    </div>
  );
};

export const LegalDocsManagerPanel: React.FC<{
  sections: SiteSectionRecord[];
  onSaved: () => void;
  onToast: (msg: string) => void;
}> = ({ sections, onSaved, onToast }) => {
  const existing = sections.find((s) => s.key === 'legal_documents');
  const initialDocs: LegalDocumentItem[] = Array.isArray(
    (existing?.data as { documents?: unknown } | undefined)?.documents,
  )
    ? ((existing?.data as { documents: LegalDocumentItem[] }).documents)
    : [];

  const [docs, setDocs] = useState<LegalDocumentItem[]>(initialDocs);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const sec = sections.find((s) => s.key === 'legal_documents');
    const next = Array.isArray((sec?.data as { documents?: unknown } | undefined)?.documents)
      ? ((sec?.data as { documents: LegalDocumentItem[] }).documents)
      : [];
    setDocs(next);
  }, [sections]);

  const persistDocs = async (nextDocs: LegalDocumentItem[], toastMsg: string) => {
    setSaving(true);
    setError(null);
    try {
      const payload = { documents: nextDocs };
      await updateSiteSection('legal_documents', payload, 'Legal Documents & Official Registrations');
      window.dispatchEvent(
        new CustomEvent('hk-site-content-updated', {
          detail: { key: 'legal_documents', data: payload },
        }),
      );
      onSaved();
      onToast(toastMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save legal documents');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const res = await uploadDocumentFiles(Array.from(fileList));
      const nowIso = new Date().toISOString();
      const created: LegalDocumentItem[] = res.files.map((f) => {
        const baseName = f.originalName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
        return {
          id: crypto.randomUUID(),
          titleEn: baseName || f.originalName,
          titleJa: baseName || f.originalName,
          url: f.url,
          fileName: f.originalName,
          fileSize: f.bytes,
          mimeType: f.mimeType,
          uploadedAt: nowIso,
        };
      });
      const nextDocs = [...docs, ...created];
      setDocs(nextDocs);
      await persistDocs(nextDocs, `Uploaded ${created.length} legal document(s)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Document upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async (doc: LegalDocumentItem) => {
    const nextDocs = docs.filter((d) => d.id !== doc.id);
    setDocs(nextDocs);
    await persistDocs(nextDocs, `Removed "${doc.titleEn || doc.fileName}"`);
    if (doc.url.startsWith('/uploads/')) {
      deleteMediaFile(doc.url).catch(() => {});
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-serif text-xl font-medium text-[#0F1B2E]">
              Legal Documents &amp; Official Registrations
            </h3>
            <p className="text-xs text-slate-500">
              Upload company registration, TAAN, NMA, tourism license, or tax certificates (PDF or Image, max 20 MB each). Shown publicly on{' '}
              <a
                href="/company/legal-documents"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#D9381E] hover:underline"
              >
                /company/legal-documents
              </a>
              .
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#D9381E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload Document(s)'}</span>
              <input
                type="file"
                multiple
                accept=".pdf,application/pdf,image/jpeg,image/png,image/webp,image/avif"
                disabled={uploading}
                onChange={(e) => {
                  void handleUploadFiles(e.target.files);
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>
            {docs.length > 0 && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void persistDocs(docs, 'Saved legal document titles')}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0E1729] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a2946] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {docs.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] p-10 text-center">
            <FileText className="mx-auto h-9 w-9 text-slate-400" />
            <div className="mt-2 text-sm font-semibold text-[#0F1B2E]">No files uploaded</div>
            <p className="mt-1 text-xs text-slate-500">
              Visitors on /company/legal-documents will see &ldquo;No files uploaded&rdquo; until you upload PDFs or scanned certificates here.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {docs.map((doc, idx) => (
              <div
                key={doc.id}
                className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs font-semibold text-slate-600">
                    <span className="rounded bg-white px-2 py-0.5 text-[#D9381E] border border-slate-200">
                      #{idx + 1}
                    </span>
                    <span>{doc.fileName}</span>
                    <span className="text-slate-400">
                      ({Math.max(1, Math.round(doc.fileSize / 1024))} KB)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={resolveMediaUrl(doc.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0F1B2E] hover:bg-slate-100"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>Preview</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleRemove(doc)}
                      className="inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500">
                      Document Title (EN)
                    </label>
                    <input
                      type="text"
                      value={doc.titleEn}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDocs((prev) =>
                          prev.map((item) => (item.id === doc.id ? { ...item, titleEn: val } : item)),
                        );
                      }}
                      className="mt-1 w-full rounded border border-slate-200 bg-white px-3 py-1.5 text-sm text-[#0F1B2E]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500">
                      Document Title (JA)
                    </label>
                    <input
                      type="text"
                      value={doc.titleJa}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDocs((prev) =>
                          prev.map((item) => (item.id === doc.id ? { ...item, titleJa: val } : item)),
                        );
                      }}
                      className="mt-1 w-full rounded border border-slate-200 bg-white px-3 py-1.5 text-sm text-[#0F1B2E]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const ARCHIVE_REGIONS = [
  { id: 'khumbu', en: 'Khumbu · Everest', ja: 'クンブ・エベレスト' },
  { id: 'annapurna', en: 'Annapurna', ja: 'アンナプルナ' },
  { id: 'manaslu', en: 'Manaslu', ja: 'マナスル' },
  { id: 'langtang', en: 'Langtang', ja: 'ランタン' },
];

export const GalleryArchiveManagerPanel: React.FC<{
  sections: SiteSectionRecord[];
  onSaved: () => void;
  onToast: (msg: string) => void;
}> = ({ sections, onSaved, onToast }) => {
  const parseAlbums = (sec?: SiteSectionRecord): PhotoAlbumItem[] => {
    const raw = (sec?.data as { albums?: unknown } | undefined)?.albums;
    if (!Array.isArray(raw)) return [];
    return (raw as Array<Record<string, unknown>>).map((a, idx) => ({
      id: String(a.id ?? `plate-${idx}`),
      title: (a.title as { ja: string; en: string }) ?? { ja: 'ヒマラヤ記録', en: 'Himalayan Plate' },
      location: (a.location as { ja: string; en: string }) ?? { ja: 'クンブ・エベレスト', en: 'Khumbu · Everest' },
      altitudeM: Number(a.altitudeM ?? 5000),
      caption: (a.caption as { ja: string; en: string }) ?? { ja: '現地アーカイブ', en: 'Field archive photograph' },
      imageUrl: String(a.imageUrl ?? ''),
    }));
  };

  const [albums, setAlbums] = useState<PhotoAlbumItem[]>(() =>
    parseAlbums(sections.find((s) => s.key === 'gallery_archive')),
  );
  const [defaultRegion, setDefaultRegion] = useState<string>('khumbu');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAlbums(parseAlbums(sections.find((s) => s.key === 'gallery_archive')));
  }, [sections]);

  const persistAlbums = async (nextAlbums: PhotoAlbumItem[], msg: string) => {
    setSaving(true);
    setError(null);
    try {
      const payload = { albums: nextAlbums };
      await updateSiteSection('gallery_archive', payload, 'Photographic Archive Plates');
      window.dispatchEvent(
        new CustomEvent('hk-site-content-updated', {
          detail: { key: 'gallery_archive', data: payload },
        }),
      );
      window.dispatchEvent(new CustomEvent('hk-media-updated'));
      onSaved();
      onToast(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save gallery');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadNewPhotos = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const files = Array.from(fileList);
      const uploaded = await uploadMediaFiles(files, 'gallery');
      const regionMeta = ARCHIVE_REGIONS.find((r) => r.id === defaultRegion) ?? ARCHIVE_REGIONS[0];
      const created: PhotoAlbumItem[] = uploaded.files.map((f) => {
        const cleanTitle = f.originalName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
        return {
          id: `plate-${crypto.randomUUID().slice(0, 8)}`,
          title: {
            en: cleanTitle || 'Himalayan Ridge Plate',
            ja: cleanTitle || 'ヒマラヤ記録写真',
          },
          location: { en: regionMeta.en, ja: regionMeta.ja },
          altitudeM: 5200,
          caption: {
            en: 'Captured on trail by Himalaya Keshiki expedition leaders.',
            ja: 'ヒマラヤ景色ガイド隊による現地撮影アーカイブ。',
          },
          imageUrl: f.url,
        };
      });
      const nextAlbums = [...albums, ...created];
      setAlbums(nextAlbums);
      await persistAlbums(nextAlbums, `Added ${created.length} photo(s) to Photographic Archive!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleReplaceSinglePhoto = async (albumId: string, fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const uploaded = await uploadMediaFiles([fileList[0]], 'gallery');
      const nextUrl = uploaded.files[0]?.url;
      if (!nextUrl) return;
      const oldUrl = albums.find((a) => a.id === albumId)?.imageUrl;
      const nextAlbums = albums.map((a) => (a.id === albumId ? { ...a, imageUrl: nextUrl } : a));
      setAlbums(nextAlbums);
      await persistAlbums(nextAlbums, 'Updated gallery plate photo!');
      if (oldUrl && oldUrl.startsWith('/uploads/')) {
        deleteMediaFile(oldUrl).catch(() => {});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Replace failed');
    } finally {
      setUploading(false);
    }
  };

  const movePlate = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= albums.length) return;
    const copy = [...albums];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setAlbums(copy);
  };

  const handleDeletePlate = async (album: PhotoAlbumItem) => {
    const nextAlbums = albums.filter((a) => a.id !== album.id);
    setAlbums(nextAlbums);
    await persistAlbums(nextAlbums, `Removed "${album.title.en}"`);
    if (album.imageUrl.startsWith('/uploads/')) {
      deleteMediaFile(album.imageUrl).catch(() => {});
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Drag & Drop Upload Zone */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-serif text-xl font-medium text-[#0F1B2E]">
              Photographic Archive Gallery Uploader ({albums.length})
            </h3>
            <p className="text-xs text-slate-500">
              Upload, reorder, caption, and tag high-resolution photos for the Homepage Photographic Archive. Plate #1 appears as the large featured photo.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={defaultRegion}
              onChange={(e) => setDefaultRegion(e.target.value)}
              aria-label="Default region tag for new uploads"
              className="rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F1B2E]"
            >
              {ARCHIVE_REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  Tag: {r.en}
                </option>
              ))}
            </select>

            {albums.length > 0 && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void persistAlbums(albums, 'Saved gallery order & captions!')}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0E1729] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D9381E] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? 'Saving...' : 'Save Gallery Changes'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Drag & Drop Dropzone */}
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void handleUploadNewPhotos(e.dataTransfer.files);
          }}
          className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
            dragOver
              ? 'border-[#D9381E] bg-[#FDF2F0]/60'
              : 'border-slate-300 bg-[#F8FAFC] hover:border-[#D9381E]/60 hover:bg-white'
          }`}
        >
          <ImagePlus className="h-9 w-9 text-[#D9381E]" />
          <div className="mt-2.5 text-sm font-semibold text-[#0F1B2E]">
            {uploading
              ? 'Uploading & optimizing photos...'
              : 'Drag & drop gallery photos here, or click to browse'}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Select up to 12 photos at once (JPEG, PNG, WEBP, AVIF · up to 2400px crisp WebP)
          </p>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif"
            disabled={uploading}
            onChange={(e) => {
              void handleUploadNewPhotos(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </label>

        {error && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </div>
        )}
      </div>

      {/* Gallery Plates Grid */}
      {albums.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-12 text-center shadow-sm">
          <Images className="mx-auto h-9 w-9 text-slate-400" />
          <div className="mt-2 text-sm font-semibold text-[#0F1B2E]">No gallery photos uploaded yet</div>
          <p className="mt-1 text-xs text-slate-500">
            Upload photos using the dropzone above to populate the Homepage Photographic Archive.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {albums.map((album, idx) => (
            <div
              key={album.id}
              className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12">
                <div className="relative h-48 bg-[#0E1729] sm:col-span-5 sm:h-auto">
                  <img
                    src={resolveMediaUrl(album.imageUrl)}
                    alt={album.title.en}
                    onError={handleImageError}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                    <span className="rounded bg-[#0E1729]/85 px-2 py-0.5 text-[11px] font-semibold text-white">
                      #{idx + 1}
                    </span>
                    {idx === 0 && (
                      <span className="rounded bg-[#D9381E] px-2 py-0.5 text-[11px] font-semibold text-white">
                        Featured Hero
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-3 p-4 sm:col-span-7">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => movePlate(idx, -1)}
                        title="Move earlier"
                        className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === albums.length - 1}
                        onClick={() => movePlate(idx, 1)}
                        title="Move later"
                        className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#0F1B2E] hover:bg-slate-100">
                        <Upload className="h-3 w-3" />
                        <span>Replace</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          disabled={uploading}
                          onChange={(e) => {
                            void handleReplaceSinglePhoto(album.id, e.target.files);
                            e.target.value = '';
                          }}
                          className="sr-only"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => void handleDeletePlate(album)}
                        className="inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={album.title.en}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAlbums((prev) =>
                          prev.map((p) =>
                            p.id === album.id ? { ...p, title: { ...p.title, en: val } } : p,
                          ),
                        );
                      }}
                      placeholder="Title (EN)"
                      className="rounded border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#0F1B2E]"
                    />
                    <input
                      type="text"
                      value={album.title.ja}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAlbums((prev) =>
                          prev.map((p) =>
                            p.id === album.id ? { ...p, title: { ...p.title, ja: val } } : p,
                          ),
                        );
                      }}
                      placeholder="Title (JA)"
                      className="rounded border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#0F1B2E]"
                    />
                    <input
                      type="text"
                      value={album.location.en}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAlbums((prev) =>
                          prev.map((p) =>
                            p.id === album.id ? { ...p, location: { ...p.location, en: val } } : p,
                          ),
                        );
                      }}
                      placeholder="Location (e.g. Khumbu, Annapurna)"
                      className="rounded border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#0F1B2E]"
                    />
                    <input
                      type="number"
                      value={album.altitudeM}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setAlbums((prev) =>
                          prev.map((p) => (p.id === album.id ? { ...p, altitudeM: val } : p)),
                        );
                      }}
                      placeholder="Altitude (m)"
                      className="rounded border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#0F1B2E]"
                    />
                  </div>

                  <input
                    type="text"
                    value={album.caption?.en ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAlbums((prev) =>
                        prev.map((p) =>
                          p.id === album.id
                            ? { ...p, caption: { ja: p.caption?.ja ?? '', en: val } }
                            : p,
                        ),
                      );
                    }}
                    placeholder="Photo caption..."
                    className="w-full rounded border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-slate-700"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface LeaderGalleryItem {
  id: string;
  url: string;
  captionEn: string;
  captionJa: string;
}

export const AboutMeLeaderMediaPanel: React.FC<{
  sections: SiteSectionRecord[];
  onSaved: () => void;
  onToast: (msg: string) => void;
}> = ({ sections, onSaved, onToast }) => {
  const existing = sections.find((s) => s.key === 'company_about-me');
  const existingData = (existing?.data && typeof existing.data === 'object'
    ? existing.data
    : {}) as Record<string, unknown>;

  const [leaderName, setLeaderName] = useState(
    typeof existingData.leaderName === 'string' && existingData.leaderName
      ? existingData.leaderName
      : 'Keshiki',
  );
  const [leaderRoleEn, setLeaderRoleEn] = useState(
    typeof existingData.leaderRoleEn === 'string' && existingData.leaderRoleEn
      ? existingData.leaderRoleEn
      : 'NMA-Certified Lead Expedition Guide · Himalaya Keshiki',
  );
  const [leaderRoleJa, setLeaderRoleJa] = useState(
    typeof existingData.leaderRoleJa === 'string' && existingData.leaderRoleJa
      ? existingData.leaderRoleJa
      : 'NMA公認 専任リードガイド · ヒマラヤ景色代表',
  );
  const [leaderPhoto, setLeaderPhoto] = useState(
    typeof existingData.leaderPhoto === 'string' ? existingData.leaderPhoto : '',
  );
  const [leaderGallery, setLeaderGallery] = useState<LeaderGalleryItem[]>(
    Array.isArray(existingData.leaderGallery)
      ? (existingData.leaderGallery as LeaderGalleryItem[])
      : [],
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const sec = sections.find((s) => s.key === 'company_about-me');
    const data = (sec?.data && typeof sec.data === 'object' ? sec.data : {}) as Record<string, unknown>;
    if (typeof data.leaderName === 'string' && data.leaderName) setLeaderName(data.leaderName);
    if (typeof data.leaderRoleEn === 'string' && data.leaderRoleEn) setLeaderRoleEn(data.leaderRoleEn);
    if (typeof data.leaderRoleJa === 'string' && data.leaderRoleJa) setLeaderRoleJa(data.leaderRoleJa);
    setLeaderPhoto(typeof data.leaderPhoto === 'string' ? data.leaderPhoto : '');
    setLeaderGallery(Array.isArray(data.leaderGallery) ? (data.leaderGallery as LeaderGalleryItem[]) : []);
  }, [sections]);

  const persistLeader = async (
    nextPhoto: string,
    nextGallery: LeaderGalleryItem[],
    toastMsg: string,
  ) => {
    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        ...existingData,
        leaderName,
        leaderRoleEn,
        leaderRoleJa,
        leaderPhoto: nextPhoto,
        leaderGallery: nextGallery,
      };
      await updateSiteSection('company_about-me', payload, 'About Me — Leader & Expeditions');
      window.dispatchEvent(
        new CustomEvent('hk-site-content-updated', {
          detail: { key: 'company_about-me', data: payload },
        }),
      );
      onSaved();
      onToast(toastMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save About Me photos');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadPortrait = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const res = await uploadMediaFiles([fileList[0]], 'avatar');
      const nextUrl = res.files[0]?.url;
      if (!nextUrl) return;
      const prevUrl = leaderPhoto;
      setLeaderPhoto(nextUrl);
      await persistLeader(nextUrl, leaderGallery, 'Updated Leader Portrait!');
      if (prevUrl && prevUrl.startsWith('/uploads/')) {
        deleteMediaFile(prevUrl).catch(() => {});
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Portrait upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleUploadExpeditionPhotos = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const res = await uploadMediaFiles(Array.from(fileList), 'gallery');
      const added: LeaderGalleryItem[] = res.files.map((f) => {
        const clean = f.originalName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
        return {
          id: `leader-exp-${crypto.randomUUID().slice(0, 8)}`,
          url: f.url,
          captionEn: clean || 'Himalayan Expedition',
          captionJa: clean || 'ヒマラヤ遠征記録',
        };
      });
      const nextGallery = [...leaderGallery, ...added];
      setLeaderGallery(nextGallery);
      await persistLeader(leaderPhoto, nextGallery, `Uploaded ${added.length} leader expedition photo(s)!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Expedition photo upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteGalleryItem = async (item: LeaderGalleryItem) => {
    const nextGallery = leaderGallery.filter((g) => g.id !== item.id);
    setLeaderGallery(nextGallery);
    await persistLeader(leaderPhoto, nextGallery, 'Removed expedition photo');
    if (item.url.startsWith('/uploads/')) {
      deleteMediaFile(item.url).catch(() => {});
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="font-serif text-xl font-medium text-[#0F1B2E]">
            About Me — Leader Portrait &amp; Expedition Photos ({leaderGallery.length})
          </h3>
          <p className="text-xs text-slate-500">
            Upload Keshiki&rsquo;s portrait and photos from past expeditions shown on{' '}
            <a
              href="/company/about-me"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#D9381E] hover:underline"
            >
              /company/about-me
            </a>
            .
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => void persistLeader(leaderPhoto, leaderGallery, 'Saved About Me leader details!')}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#0E1729] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D9381E] disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : 'Save Leader Details'}</span>
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Portrait + Name/Role */}
        <div className="space-y-3 rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 lg:col-span-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Leader Portrait
          </div>
          <div className="flex items-center gap-4">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-[#0E1729]">
              {leaderPhoto ? (
                <img
                  src={resolveMediaUrl(leaderPhoto)}
                  alt={leaderName}
                  onError={handleImageError}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                  No Photo
                </div>
              )}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#D9381E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploading ? 'Uploading...' : leaderPhoto ? 'Change Portrait' : 'Upload Portrait'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                disabled={uploading}
                onChange={(e) => {
                  void handleUploadPortrait(e.target.files);
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500">Leader Name</label>
            <input
              type="text"
              value={leaderName}
              onChange={(e) => setLeaderName(e.target.value)}
              className="mt-1 w-full rounded border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-[#0F1B2E]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500">Role / Title (EN)</label>
            <input
              type="text"
              value={leaderRoleEn}
              onChange={(e) => setLeaderRoleEn(e.target.value)}
              className="mt-1 w-full rounded border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F1B2E]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500">Role / Title (JA)</label>
            <input
              type="text"
              value={leaderRoleJa}
              onChange={(e) => setLeaderRoleJa(e.target.value)}
              className="mt-1 w-full rounded border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#0F1B2E]"
            />
          </div>
        </div>

        {/* Expedition Photos */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Expeditions Led Photos
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#D9381E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]">
              <ImagePlus className="h-3.5 w-3.5" />
              <span>{uploading ? 'Uploading...' : 'Add Expedition Photo(s)'}</span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif"
                disabled={uploading}
                onChange={(e) => {
                  void handleUploadExpeditionPhotos(e.target.files);
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>
          </div>

          {leaderGallery.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] p-8 text-center text-xs text-slate-500">
              No expedition photos uploaded yet. Click &ldquo;Add Expedition Photo(s)&rdquo; to showcase past treks led by {leaderName}.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {leaderGallery.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-lg border border-slate-200 bg-[#F8FAFC] p-3"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded bg-[#0E1729]">
                    <img
                      src={resolveMediaUrl(item.url)}
                      alt={item.captionEn}
                      onError={handleImageError}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => void handleDeleteGalleryItem(item)}
                      className="absolute right-2 top-2 rounded bg-red-600/90 p-1.5 text-white hover:bg-red-700"
                      title="Delete photo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2.5 grid grid-cols-1 gap-2">
                    <input
                      type="text"
                      value={item.captionEn}
                      onChange={(e) => {
                        const val = e.target.value;
                        setLeaderGallery((prev) =>
                          prev.map((g) => (g.id === item.id ? { ...g, captionEn: val } : g)),
                        );
                      }}
                      placeholder="Caption (EN) — e.g. Everest Base Camp 2025"
                      className="w-full rounded border border-slate-200 bg-white px-2.5 py-1 text-xs text-[#0F1B2E]"
                    />
                    <input
                      type="text"
                      value={item.captionJa}
                      onChange={(e) => {
                        const val = e.target.value;
                        setLeaderGallery((prev) =>
                          prev.map((g) => (g.id === item.id ? { ...g, captionJa: val } : g)),
                        );
                      }}
                      placeholder="Caption (JA)"
                      className="w-full rounded border border-slate-200 bg-white px-2.5 py-1 text-xs text-[#0F1B2E]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
