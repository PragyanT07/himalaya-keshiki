import React, { useEffect, useState } from 'react';
import { ExternalLink, Palette, RotateCcw, Save } from 'lucide-react';
import { fetchSiteContent, updateSiteSection } from '../../services/api';
import type { JournalPostRecord } from '../../types/api';
import {
  BLOG_THEME_PRESETS,
  DEFAULT_BLOG_THEME,
  mergeBlogTheme,
  type BlogThemeConfig,
} from '../../types/blog';

export const BlogThemeCustomizer: React.FC<{
  posts: JournalPostRecord[];
  onToast: (msg: string) => void;
}> = ({ posts, onToast }) => {
  const [theme, setTheme] = useState<BlogThemeConfig>(DEFAULT_BLOG_THEME);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSiteContent()
      .then((res) => {
        if (res?.sections?.blog_theme) {
          setTheme(mergeBlogTheme(res.sections.blog_theme));
        }
      })
      .catch(() => {});
  }, []);

  const updateField = <K extends keyof BlogThemeConfig>(key: K, value: BlogThemeConfig[K]) => {
    setTheme((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateSiteSection(
        'blog_theme',
        theme as unknown as Record<string, unknown>,
        'Blog Page Appearance & Layout',
      );
      window.dispatchEvent(
        new CustomEvent('hk-site-content-updated', {
          detail: { key: 'blog_theme', data: theme },
        }),
      );
      onToast('Saved Blog page customization!');
    } finally {
      setSaving(false);
    }
  };

  const colorFields: { key: keyof BlogThemeConfig; label: string }[] = [
    { key: 'heroBgColor', label: 'Hero Background' },
    { key: 'pageBgColor', label: 'Page Background' },
    { key: 'cardBgColor', label: 'Card Background' },
    { key: 'textColor', label: 'Primary Text' },
    { key: 'accentColor', label: 'Primary Accent' },
    { key: 'secondaryAccent', label: 'Secondary / Tag Accent' },
  ];

  return (
    <div className="space-y-5 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FDF2F0] text-[#D9381E]">
            <Palette className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-serif text-xl font-medium text-[#0F1B2E]">
              Blog Page Customizer (/blog)
            </h3>
            <p className="text-xs text-slate-500">
              Customize colors, typography, layout style, header copy, and featured article.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/blog"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1B2E] hover:bg-slate-50"
          >
            <span>Open /blog</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={() => setTheme(DEFAULT_BLOG_THEME)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#D9381E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : 'Save Blog Theme'}</span>
          </button>
        </div>
      </div>

      {/* Quick Presets */}
      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Theme Presets
        </div>
        <div className="flex flex-wrap gap-2">
          {BLOG_THEME_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setTheme((prev) => ({ ...prev, ...preset.theme }))}
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0F1B2E] transition-colors hover:border-[#D9381E]/50 hover:bg-white"
            >
              <span
                className="h-3 w-3 rounded-full border border-black/15"
                style={{ backgroundColor: preset.theme.heroBgColor }}
              />
              <span
                className="h-3 w-3 rounded-full border border-black/15"
                style={{ backgroundColor: preset.theme.accentColor }}
              />
              <span>{preset.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Color Pickers */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {colorFields.map(({ key, label }) => {
          const val = String(theme[key]);
          return (
            <div key={key} className="rounded-md border border-slate-200 bg-[#F8FAFC] p-2.5">
              <label className="block text-[11px] font-semibold text-slate-600">{label}</label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  type="color"
                  value={val}
                  onChange={(e) => updateField(key, e.target.value as never)}
                  className="h-7 w-8 cursor-pointer rounded border border-slate-300 bg-transparent p-0"
                />
                <input
                  type="text"
                  value={val}
                  onChange={(e) => updateField(key, e.target.value as never)}
                  className="w-full rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-700"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Typography, Layout & Card Shape */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600">Heading Font</label>
          <select
            value={theme.fontStyle}
            onChange={(e) =>
              updateField('fontStyle', e.target.value as BlogThemeConfig['fontStyle'])
            }
            className="mt-1.5 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F1B2E]"
          >
            <option value="serif">Editorial Serif (Cormorant)</option>
            <option value="mincho">Japanese Mincho (Shippori)</option>
            <option value="sans">Modern Sans (DM Sans)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600">Article Layout</label>
          <select
            value={theme.layoutStyle}
            onChange={(e) =>
              updateField('layoutStyle', e.target.value as BlogThemeConfig['layoutStyle'])
            }
            className="mt-1.5 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F1B2E]"
          >
            <option value="editorial-grid">3-Column Editorial Grid</option>
            <option value="magazine-split">2-Column Magazine Split</option>
            <option value="minimal-list">Minimal Editorial List</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600">Card Corners</label>
          <select
            value={theme.cardRadius}
            onChange={(e) =>
              updateField('cardRadius', e.target.value as BlogThemeConfig['cardRadius'])
            }
            className="mt-1.5 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F1B2E]"
          >
            <option value="sharp">Sharp Architectural (2px)</option>
            <option value="rounded">Standard Rounded (8px)</option>
            <option value="soft">Soft Editorial (16px)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600">Featured Post</label>
          <select
            value={theme.featuredSlug}
            onChange={(e) => updateField('featuredSlug', e.target.value)}
            className="mt-1.5 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F1B2E]"
          >
            <option value="">First Published Post (Auto)</option>
            {posts.map((p) => (
              <option key={p.id} value={p.slug}>
                {p.titleEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Header Copy & Hero Image */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-slate-600">Blog Title (EN)</label>
          <input
            type="text"
            value={theme.titleEn}
            onChange={(e) => updateField('titleEn', e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600">Blog Title (JA)</label>
          <input
            type="text"
            value={theme.titleJa}
            onChange={(e) => updateField('titleJa', e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600">Subtitle (EN)</label>
          <textarea
            rows={2}
            value={theme.subtitleEn}
            onChange={(e) => updateField('subtitleEn', e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600">Subtitle (JA)</label>
          <textarea
            rows={2}
            value={theme.subtitleJa}
            onChange={(e) => updateField('subtitleJa', e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center gap-5">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={theme.showSearch}
              onChange={(e) => updateField('showSearch', e.target.checked)}
              className="rounded border-slate-300 text-[#D9381E]"
            />
            <span>Show Search Bar</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={theme.showCategoryFilter}
              onChange={(e) => updateField('showCategoryFilter', e.target.checked)}
              className="rounded border-slate-300 text-[#D9381E]"
            />
            <span>Show Category Filter</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={theme.showReadTime}
              onChange={(e) => updateField('showReadTime', e.target.checked)}
              className="rounded border-slate-300 text-[#D9381E]"
            />
            <span>Show Reading Time</span>
          </label>
        </div>

        {/* Live Mini Preview Strip */}
        <div
          className="flex items-center gap-3 rounded-md border border-slate-200 px-3.5 py-2 text-xs"
          style={{ backgroundColor: theme.pageBgColor, color: theme.textColor }}
        >
          <span
            className="rounded px-2 py-0.5 font-semibold text-white"
            style={{ backgroundColor: theme.heroBgColor }}
          >
            Hero
          </span>
          <span
            className="rounded border px-2 py-0.5 font-medium"
            style={{ backgroundColor: theme.cardBgColor, borderColor: theme.secondaryAccent }}
          >
            Card Preview
          </span>
          <span
            className="rounded px-2 py-0.5 font-semibold text-white"
            style={{ backgroundColor: theme.accentColor }}
          >
            CTA
          </span>
        </div>
      </div>
    </div>
  );
};
