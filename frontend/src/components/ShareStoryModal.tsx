import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Star, X } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { fetchExpeditions, submitReview } from '../services/api';
import type { Expedition, TrekkerStory } from '../types/api';

interface ShareStoryModalProps {
  open: boolean;
  defaultExpeditionSlug?: string;
  onClose: () => void;
  onSubmitted: (story: TrekkerStory) => void;
}

export const ShareStoryModal: React.FC<ShareStoryModalProps> = ({
  open,
  defaultExpeditionSlug,
  onClose,
  onSubmitted,
}) => {
  const { locale, lt } = useLocale();
  const [expeditions, setExpeditions] = useState<Expedition[]>([]);
  const [expeditionSlug, setExpeditionSlug] = useState(
    defaultExpeditionSlug ?? 'everest-base-camp-kala-patthar',
  );
  const [authorName, setAuthorName] = useState('');
  const [origin, setOrigin] = useState('');
  const [dateLabel, setDateLabel] = useState(locale === 'ja' ? '2026年 秋' : 'Autumn 2026');
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedStory, setSubmittedStory] = useState<TrekkerStory | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    fetchExpeditions().then((list) => {
      setExpeditions(list);
      if (defaultExpeditionSlug) {
        setExpeditionSlug(defaultExpeditionSlug);
      } else if (list.length > 0) {
        setExpeditionSlug((prev) => prev || list[0].slug);
      }
    });
  }, [open, defaultExpeditionSlug]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (dropdownOpen) setDropdownOpen(false);
        else onClose();
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [open, dropdownOpen, onClose]);

  if (!open) return null;

  const selectedExp =
    expeditions.find((e) => e.slug === expeditionSlug) ?? expeditions[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !quote.trim()) return;
    setSubmitting(true);
    const created = await submitReview({
      expeditionSlug,
      authorName,
      origin: origin.trim() || (locale === 'ja' ? '日本' : 'International'),
      dateLabel: dateLabel.trim() || '2026',
      rating,
      quote,
      locale,
    });
    setSubmitting(false);
    setSubmittedStory(created);
    onSubmitted(created);
    setAuthorName('');
    setOrigin('');
    setQuote('');
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B111E]/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'ja' ? '体験記を投稿する' : 'Share Your Expedition Story'}
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 text-[#0F1B2E] shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={() => {
            setSubmittedStory(null);
            onClose();
          }}
          aria-label="Close review modal"
          className="absolute right-4 top-4 rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F1B2E]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
          {locale === 'ja' ? 'FIELD REPORT · 体験記投稿' : 'FIELD REPORT · VERIFIED ARCHIVE'}
        </div>
        <h3
          className={`mt-2 text-2xl font-medium text-[#0F1B2E] ${
            locale === 'ja' ? 'font-mincho' : 'font-serif'
          }`}
        >
          {locale === 'ja' ? 'あなたのヒマラヤ体験記を共有' : 'Share Your Expedition Story'}
        </h3>

        {submittedStory ? (
          <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50/70 p-5">
            <div className="text-sm font-semibold text-emerald-800">
              {locale === 'ja'
                ? '体験記を公開アーカイブに登録しました'
                : 'Trail Report Published'}
            </div>
            <p className="mt-2 text-[15px] leading-relaxed text-slate-700">
              {locale === 'ja'
                ? '貴重なレポートをありがとうございます。レビュー一覧およびタメル運営デスクへ反映されました。'
                : 'Thank you for sharing your mountain dispatch. Your story is now live in our trekker archive.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmittedStory(null);
                onClose();
              }}
              className="mt-5 w-full rounded-md bg-[#0E1729] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#D9381E]"
            >
              {locale === 'ja' ? '閉じる' : 'Done'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  {locale === 'ja' ? 'お名前' : 'Trekker Name'}
                </label>
                <input
                  required
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder={locale === 'ja' ? '佐藤 美咲' : 'Misaki Sato'}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#0F1B2E] focus:border-[#D9381E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  {locale === 'ja' ? '都市 / 国' : 'City / Country'}
                </label>
                <input
                  required
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder={locale === 'ja' ? '東京, 日本' : 'Tokyo, Japan'}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#0F1B2E] focus:border-[#D9381E] focus:outline-none"
                />
              </div>
            </div>

            {/* Custom Popover Selector for Expedition Completed */}
            <div ref={dropdownRef} className="relative">
              <label className="block text-[13px] font-medium text-slate-600">
                {locale === 'ja' ? '踏破ルート' : 'Expedition Completed'}
              </label>
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                className="mt-1 flex w-full items-center justify-between rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-left text-sm font-medium text-[#0F1B2E] focus:border-[#D9381E] focus:outline-none"
              >
                <span className="truncate">
                  {selectedExp ? lt(selectedExp.title) : expeditionSlug}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                    dropdownOpen ? 'rotate-180 text-[#D9381E]' : ''
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-56 overflow-y-auto rounded-md border border-slate-200 bg-white p-1.5 shadow-xl">
                  {expeditions.map((exp) => {
                    const active = exp.slug === expeditionSlug;
                    return (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => {
                          setExpeditionSlug(exp.slug);
                          setDropdownOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors ${
                          active
                            ? 'bg-slate-100 font-semibold text-[#0F1B2E]'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="truncate">{lt(exp.title)}</span>
                        {active && <Check className="h-4 w-4 shrink-0 text-[#D9381E]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  {locale === 'ja' ? '参加時期 (年月)' : 'Month / Year'}
                </label>
                <input
                  required
                  type="text"
                  value={dateLabel}
                  onChange={(e) => setDateLabel(e.target.value)}
                  placeholder={locale === 'ja' ? '2026年11月' : 'November 2026'}
                  className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#0F1B2E] focus:border-[#D9381E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-slate-600">
                  {locale === 'ja' ? '総合評価' : 'Rating'}
                </label>
                <div className="mt-1.5 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="rounded p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= rating
                            ? 'fill-[#D9381E] text-[#D9381E]'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-1.5 text-sm font-semibold text-[#0F1B2E] tabular-nums">
                    {rating}.0 / 5
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-slate-600">
                {locale === 'ja' ? '体験記・感想' : 'Your Trail Story'}
              </label>
              <textarea
                required
                rows={4}
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder={
                  locale === 'ja'
                    ? 'ガイドの対応、高所順応のペース、山小屋の印象などをぜひお聞かせください。'
                    : 'Share how your Sherpa guide paced the ascent, teahouse hospitality, or summit morning...'
                }
                className="mt-1 w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#0F1B2E] focus:border-[#D9381E] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-[#D9381E] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {submitting
                ? locale === 'ja'
                  ? '送信中...'
                  : 'Publishing...'
                : locale === 'ja'
                  ? '体験記を投稿する'
                  : 'Publish Expedition Story'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
