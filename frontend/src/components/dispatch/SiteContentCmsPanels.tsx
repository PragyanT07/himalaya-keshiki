import React, { useEffect, useState } from 'react';
import { ExternalLink, FileText, Plus, Save, Trash2, Upload } from 'lucide-react';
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
  type LegalDocumentItem,
} from '../../services/api';
import type {
  Expedition,
  HomeFaqRecord,
  JournalPostRecord,
  SiteSectionRecord,
} from '../../types/api';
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
