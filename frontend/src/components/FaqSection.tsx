import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { fetchFaqs } from '../services/api';
import type { FaqItem, HomeFaqRecord } from '../types/api';

interface FaqSectionProps {
  cmsFaqs?: HomeFaqRecord[];
}

export const FaqSection: React.FC<FaqSectionProps> = ({ cmsFaqs }) => {
  const { locale, t, lt } = useLocale();
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (cmsFaqs && cmsFaqs.length > 0) {
      const mapped = cmsFaqs.map((f) => ({
        id: f.id,
        question: { ja: f.questionJa, en: f.questionEn },
        answer: { ja: f.answerJa, en: f.answerEn },
      }));
      setFaqs(mapped);
      setOpenId(mapped[0].id);
      return;
    }
    fetchFaqs().then((list) => {
      setFaqs(list);
      if (list.length > 0) setOpenId(list[0].id);
    });
  }, [cmsFaqs]);

  return (
    <section id="faqs" className="bg-[#F8FAFC] py-24 text-[#0F1B2E]">
      <div className="mx-auto max-w-4xl px-4 sm:px-8">
        <div className="border-b border-slate-200/80 pb-6">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D9381E]">
            {locale === 'ja' ? 'EXPEDITION BRIEFING · FAQS' : 'EXPEDITION BRIEFING · FAQS'}
          </div>
          <h2
            className={`mt-2 font-medium text-[#0F1B2E] ${
              locale === 'ja' ? 'font-mincho' : 'font-serif'
            }`}
            style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)' }}
          >
            {t('faqTitle')}
          </h2>
        </div>

        <div className="mt-8 divide-y divide-slate-100 rounded-lg border border-slate-200/85 bg-white shadow-[0_4px_20px_rgba(15,27,46,0.04)]">
          {faqs.length === 0 ? (
            <div className="px-6 py-10 text-center text-base text-slate-500">
              {locale === 'ja'
                ? 'よくある質問は現在準備中です。'
                : 'Expedition FAQs are currently being prepared.'}
            </div>
          ) : (
          faqs.map((faq, idx) => {
            const isOpen = openId === faq.id;
            return (
              <div key={faq.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : faq.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-slate-50/80"
                >
                  <div className="flex items-center gap-4">
                    <span className="font-serif text-lg font-medium text-[#D9381E] tabular-nums">
                      0{idx + 1}
                    </span>
                    <span
                      className={`text-base font-medium text-[#0F1B2E] sm:text-lg ${
                        locale === 'ja' ? 'font-mincho' : 'font-serif'
                      }`}
                    >
                      {lt(faq.question)}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#D9381E]' : ''
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: 'easeOut' }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-slate-100 bg-[#F8FAFC]/60 px-6 py-4 pl-14 text-[15px] leading-relaxed text-slate-600">
                        {lt(faq.answer)}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
          )}
        </div>
      </div>
    </section>
  );
};
