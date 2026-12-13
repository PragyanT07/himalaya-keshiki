import React from 'react';
import { Activity, Coffee, ShieldCheck, Wallet } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export const OmotenashiStrip: React.FC = () => {
  const { t } = useLocale();

  const pillars = [
    {
      icon: ShieldCheck,
      code: '01',
      title: t('omotenashi1Title'),
      desc: t('omotenashi1Desc'),
    },
    {
      icon: Activity,
      code: '02',
      title: t('omotenashi2Title'),
      desc: t('omotenashi2Desc'),
    },
    {
      icon: Coffee,
      code: '03',
      title: t('omotenashi3Title'),
      desc: t('omotenashi3Desc'),
    },
    {
      icon: Wallet,
      code: '04',
      title: t('omotenashi4Title'),
      desc: t('omotenashi4Desc'),
    },
  ];

  return (
    <section className="border-y border-white/10 bg-[#0E1729] text-[#F8FAFC]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <div className="grid grid-cols-1 divide-y divide-white/10 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.code} className="flex items-start gap-3.5 px-4 py-6">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/[0.04] text-[#E6B85C]">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[13px] font-medium tracking-[0.12em] text-[#E6B85C]">
                    Omotenashi · {item.code}
                  </div>
                  <h3 className="mt-1 text-[15px] font-semibold text-[#F8FAFC]">{item.title}</h3>
                  <p className="mt-1 text-[14px] leading-relaxed text-slate-300/85">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
