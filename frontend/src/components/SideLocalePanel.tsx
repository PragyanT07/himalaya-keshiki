import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Globe, X } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export const SideLocalePanel: React.FC = () => {
  const { locale, currency, isJapanDetected, setLocale, setCurrency } = useLocale();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  return (
    <div
      ref={panelRef}
      className="fixed right-0 top-1/2 z-[55] -translate-y-1/2"
      aria-label="Language and currency side panel"
    >
      <AnimatePresence mode="wait">
        {!open ? (
          <motion.button
            key="side-locale-trigger"
            type="button"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            transition={{ duration: 0.18 }}
            onClick={() => setOpen(true)}
            aria-label={locale === 'ja' ? '言語・通貨パネルを開く' : 'Open language & currency panel'}
            className="flex flex-col items-center gap-1.5 rounded-l-lg border border-r-0 border-[#C69214]/40 bg-[#0A1120]/90 px-2.5 py-3 text-slate-100 shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-colors hover:border-[#C69214] hover:bg-[#111B30]"
          >
            <Globe className="h-4 w-4 text-[#E6B85C]" />
            <span className="text-[11px] font-semibold tracking-wider text-white">
              {locale === 'ja' ? 'JP' : 'EN'}
            </span>
            <span className="h-[1px] w-3.5 bg-white/20" />
            <span className="text-[11px] font-medium text-[#E6B85C]">
              {currency === 'JPY' ? '¥' : '$'}
            </span>
          </motion.button>
        ) : (
          <motion.div
            key="side-locale-drawer"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="w-64 rounded-l-xl border border-r-0 border-white/15 bg-[#0A1120]/95 p-4 text-slate-100 shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-[#E6B85C]" />
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-200">
                  {locale === 'ja' ? '言語・通貨' : 'Language & Currency'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close language panel"
                className="rounded-md p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3.5 space-y-3">
              <div>
                <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  {locale === 'ja' ? '表示言語' : 'Language'}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLocale('ja')}
                    className={`rounded-md border px-2.5 py-2 text-xs font-medium transition-colors ${
                      locale === 'ja'
                        ? 'border-[#D9381E] bg-[#D9381E]/20 text-white'
                        : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    日本語
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocale('en')}
                    className={`rounded-md border px-2.5 py-2 text-xs font-medium transition-colors ${
                      locale === 'en'
                        ? 'border-[#D9381E] bg-[#D9381E]/20 text-white'
                        : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  {locale === 'ja' ? '表示通貨' : 'Currency'}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrency('JPY')}
                    className={`rounded-md border px-2.5 py-2 text-xs font-medium transition-colors ${
                      currency === 'JPY'
                        ? 'border-[#C69214] bg-[#C69214]/20 text-[#F5D076]'
                        : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    ¥ JPY
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrency('USD')}
                    className={`rounded-md border px-2.5 py-2 text-xs font-medium transition-colors ${
                      currency === 'USD'
                        ? 'border-[#C69214] bg-[#C69214]/20 text-[#F5D076]'
                        : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    $ USD
                  </button>
                </div>
              </div>

              <div className="border-t border-white/10 pt-2.5 text-[11px] text-slate-400">
                {locale === 'ja'
                  ? `地域判定: ${isJapanDetected ? '日本 (日本語推奨)' : '海外 (English推奨)'}`
                  : `Region: ${isJapanDetected ? 'Japan (Japanese)' : 'International (English)'}`}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
