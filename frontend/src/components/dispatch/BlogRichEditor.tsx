import React, { useRef, useState } from 'react';
import { Bold, Eye, Heading2, Heading3, Italic, List, Palette, Quote } from 'lucide-react';
import {
  BlogRichContent,
  parseBlogBody,
  serializeBlogBody,
  type ArticleContentStyle,
} from '../../utils/blogContent';

interface BlogRichEditorProps {
  value: string;
  onChange: (serialized: string) => void;
  placeholder?: string;
  rows?: number;
}

export const BlogRichEditor: React.FC<BlogRichEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write your article content...',
  rows = 6,
}) => {
  const parsed = parseBlogBody(value);
  const [style, setStyle] = useState<ArticleContentStyle>(parsed.style);
  const [content, setContent] = useState<string>(parsed.content);
  const [inlineColor, setInlineColor] = useState<string>('#D9381E');
  const [preview, setPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const emit = (nextContent: string, nextStyle: ArticleContentStyle) => {
    setContent(nextContent);
    setStyle(nextStyle);
    onChange(serializeBlogBody(nextContent, nextStyle));
  };

  const insertSnippet = (before: string, after = '', fallbackText = 'text') => {
    const el = textareaRef.current;
    if (!el) {
      emit(`${content}${before}${fallbackText}${after}`, style);
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const selected = content.slice(start, end) || fallbackText;
    const next = content.slice(0, start) + before + selected + after + content.slice(end);
    emit(next, style);
    window.setTimeout(() => {
      el.focus();
      const cursor = start + before.length + selected.length + after.length;
      el.setSelectionRange(cursor, cursor);
    }, 10);
  };

  return (
    <div className="space-y-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
      {/* Article Content Colors & Font Size */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
            <span>Heading Color</span>
            <input
              type="color"
              value={style.headingColor}
              onChange={(e) => emit(content, { ...style, headingColor: e.target.value })}
              className="h-6 w-7 cursor-pointer rounded border border-slate-300 bg-white p-0"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
            <span>Body Color</span>
            <input
              type="color"
              value={style.bodyColor}
              onChange={(e) => emit(content, { ...style, bodyColor: e.target.value })}
              className="h-6 w-7 cursor-pointer rounded border border-slate-300 bg-white p-0"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
            <span>Quote / Accent</span>
            <input
              type="color"
              value={style.quoteColor}
              onChange={(e) => emit(content, { ...style, quoteColor: e.target.value })}
              className="h-6 w-7 cursor-pointer rounded border border-slate-300 bg-white p-0"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
            <span>Size</span>
            <select
              value={style.fontSizePx}
              onChange={(e) => emit(content, { ...style, fontSizePx: Number(e.target.value) })}
              className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-[#0F1B2E]"
            >
              <option value={15}>15px</option>
              <option value={17}>17px</option>
              <option value={19}>19px</option>
              <option value={21}>21px</option>
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={() => setPreview((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
            preview
              ? 'bg-[#0E1729] text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>{preview ? 'Edit Source' : 'Live Preview'}</span>
        </button>
      </div>

      {/* Formatting Toolbar */}
      {!preview && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => insertSnippet('\n\n## ', '', 'Section Heading')}
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            title="Insert H2 Heading"
          >
            <Heading2 className="h-3.5 w-3.5" />
            <span>H2</span>
          </button>
          <button
            type="button"
            onClick={() => insertSnippet('\n\n### ', '', 'Subheading')}
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            title="Insert H3 Subheading"
          >
            <Heading3 className="h-3.5 w-3.5" />
            <span>H3</span>
          </button>
          <button
            type="button"
            onClick={() => insertSnippet('**', '**', 'bold text')}
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            title="Bold"
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => insertSnippet('*', '*', 'italic text')}
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            title="Italic"
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => insertSnippet('\n\n> ', '', 'Highlighted quote or field note')}
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            title="Insert Quote"
          >
            <Quote className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => insertSnippet('\n\n- ', '', 'Bullet point')}
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            title="Insert Bullet List"
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <div className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5">
            <input
              type="color"
              value={inlineColor}
              onChange={(e) => setInlineColor(e.target.value)}
              className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0"
              title="Pick text color"
            />
            <button
              type="button"
              onClick={() =>
                insertSnippet(`[color=${inlineColor}]`, '[/color]', 'colored text')
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#D9381E]"
            >
              <Palette className="h-3 w-3" />
              <span>Color Span</span>
            </button>
          </div>
        </div>
      )}

      {preview ? (
        <div className="rounded-md border border-slate-200 bg-white p-5">
          <BlogRichContent rawBody={serializeBlogBody(content, style)} />
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          rows={rows}
          value={content}
          onChange={(e) => emit(e.target.value, style)}
          placeholder={placeholder}
          className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F1B2E] focus:border-[#D9381E] focus:outline-none"
        />
      )}
    </div>
  );
};
