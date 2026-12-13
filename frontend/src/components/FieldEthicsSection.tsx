import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, ChevronDown } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

interface FieldEthicsSectionProps {
  sectionData?: Record<string, unknown>;
}

export const FieldEthicsSection: React.FC<FieldEthicsSectionProps> = ({ sectionData }) => {
  const { locale, t } = useLocale();
  const [activeNum, setActiveNum] = useState<string>('01');

  const standards = [
    {
      num: '01',
      tag: { ja: '医療プロトコル', en: 'Medical Protocol' },
      title: {
        ja: '朝夕2回の SpO2 計測 & 高圧チャンバー携行',
        en: 'Twice-Daily SpO2 & Gamow PAC Support',
      },
      body: {
        ja: '毎朝・毎夕に全隊員の血中酸素飽和度と脈拍を記録し、高山病の初期兆候を数値で管理。高所遠征には携帯用高圧チャンバー（Gamow PAC）と緊急酸素・衛星通信を携行します。',
        en: 'Morning & evening pulse oximetry logs catch AMS indicators early, backed by portable hyperbaric Gamow PAC support, emergency oxygen, and satellite comms.',
      },
      telemetry: {
        ja: 'パルスオキシメトリー: 07:00 & 19:00 (>3,000m) · 携帯高圧バッグ · Garmin inReach',
        en: 'Pulse Oximetry: 07:00 & 19:00 > 3,000m · Portable Hyperbaric Bag · Garmin inReach',
      },
    },
    {
      num: '02',
      tag: { ja: '1:4 ガイド比率', en: '1:4 Guide Ratio' },
      title: {
        ja: 'NMA公認シェルパ・リーダー 1:4 安全比率',
        en: '1:4 NMA-Certified Sherpa Leaders',
      },
      body: {
        ja: '4名につき1名以上のネパール登山協会（NMA）公認ガイドを配置。ソルクンブ・マナン出身の日本語・英語対応リーダーが歩幅に寄り添います。',
        en: 'Strict maximum 1:4 guide-to-trekker ratio led by native Solukhumbu and Manang NMA-certified Sherpas fluent in Japanese and English.',
      },
    },
    {
      num: '03',
      tag: { ja: 'IPPG ポーター基準', en: 'IPPG Welfare' },
      title: {
        ja: 'IPPG基準 ポーター積載上限20kg厳守',
        en: 'Strict 20kg IPPG Porter Load Cap',
      },
      body: {
        ja: '出発前のデジタル計量で1名20kg上限を厳守。4シーズン対応の防寒装備貸与、適正賃金、および山岳救助保険の完備をお約束します。',
        en: 'Enforced pre-trek digital weigh-in at 20kg max per porter, complete with four-season gear issue, fair wages, and full rescue insurance.',
      },
    },
    {
      num: '04',
      tag: { ja: 'エコ・山小屋確約', en: 'Eco-Verified' },
      title: {
        ja: '山小屋事前確約 & 脱プラスチック給水体制',
        en: 'Pre-Reserved Teahouses & Plastic-Free Hydration',
      },
      body: {
        ja: '繁忙期でも清潔なツイン個室ロッジを事前確保。全日程でUV殺菌・煮沸済みの安全な飲料水を供給し、ペットボトル廃棄ゼロを実現します。',
        en: 'Guaranteed private twin rooms pre-reserved in peak seasons, paired with UV-purified and boiled water refills to eliminate trail plastic.',
      },
    },
  ];

  const credentials = [
    { code: 'TAAN', label: 'Trekking Agencies’ Association of Nepal · Reg. 2489' },
    { code: 'NMA', label: 'Nepal Mountaineering Association · Certified Guides' },
    { code: 'IPPG', label: 'International Porter Protection Group · Compliant' },
    { code: 'WFR', label: 'Wilderness First Responder · High-Altitude Medical' },
  ];

  return (
    <section
      id="field-ethics"
      className="border-y border-slate-200/80 bg-[#F4F6F9] py-24 text-[#0F1B2E]"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Column: Editorial Heading + White Architectural Credentials Plate */}
          <div className="flex flex-col justify-between space-y-8 lg:col-span-5">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D9381E]">
                {locale === 'ja'
                  ? String(sectionData?.eyebrowJa ?? t('ethicsEyebrow'))
                  : String(sectionData?.eyebrowEn ?? t('ethicsEyebrow'))}
              </div>
              <h2
                className={`mt-3 font-medium leading-[1.15] text-[#0F1B2E] ${
                  locale === 'ja' ? 'font-mincho' : 'font-serif'
                }`}
                style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)' }}
              >
                {locale === 'ja'
                  ? String(sectionData?.titleJa ?? t('ethicsTitle'))
                  : String(sectionData?.titleEn ?? t('ethicsTitle'))}
              </h2>
              <p className="mt-4 text-base leading-[1.65] text-slate-600">
                {locale === 'ja'
                  ? String(sectionData?.subtitleJa ?? t('ethicsSubtitle'))
                  : String(sectionData?.subtitleEn ?? t('ethicsSubtitle'))}
              </p>
            </div>

            {/* White Architectural Credentials Plate */}
            <div className="rounded-lg border border-slate-200/90 bg-white p-6 shadow-[0_8px_30px_rgba(15,27,46,0.04)]">
              <div className="mb-4 text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                ACCREDITED ALPINE CREDENTIALS
              </div>
              <div className="divide-y divide-slate-100">
                {credentials.map((cred) => (
                  <div key={cred.code} className="flex items-center justify-between gap-4 py-3">
                    <span className="shrink-0 rounded-md border border-[#D9381E]/20 bg-[#FDF2F0] px-2.5 py-1 text-[13px] font-semibold text-[#D9381E]">
                      {cred.code}
                    </span>
                    <span className="text-right text-[13px] font-medium text-slate-600">
                      {cred.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Spotlight / Accordion Pillars */}
          <div className="space-y-3 lg:col-span-7">
            {standards.map((std) => {
              const isActive = activeNum === std.num;
              return (
                <div
                  key={std.num}
                  onMouseEnter={() => setActiveNum(std.num)}
                  onClick={() => setActiveNum(std.num)}
                  className={`cursor-pointer rounded-lg border transition-all duration-200 ${
                    isActive
                      ? 'border-slate-200/90 border-l-[3px] border-l-[#D9381E] bg-white shadow-[0_12px_32px_rgba(15,27,46,0.06)]'
                      : 'border-slate-200/80 bg-white/65 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 px-6 py-5">
                    <div className="flex items-center gap-4">
                      <span
                        className={`w-7 shrink-0 font-serif text-xl font-medium tabular-nums ${
                          isActive ? 'text-[#D9381E]' : 'text-slate-400'
                        }`}
                      >
                        {std.num}
                      </span>
                      <h3
                        className={`text-lg font-medium text-[#0F1B2E] sm:text-xl ${
                          locale === 'ja' ? 'font-mincho' : 'font-serif'
                        }`}
                      >
                        {std.title[locale]}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="hidden rounded-md bg-slate-100 px-2.5 py-1 text-[13px] font-medium text-slate-600 sm:inline-block">
                        {std.tag[locale]}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                          isActive ? 'rotate-180 text-[#D9381E]' : ''
                        }`}
                      />
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {isActive && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-slate-100 px-6 pb-5 pt-3.5 pl-16">
                          <p className="text-[15px] leading-relaxed text-slate-600">
                            {std.body[locale]}
                          </p>
                          {std.telemetry && (
                            <div className="mt-3.5 inline-flex items-center gap-2 rounded-md border border-[#D9381E]/20 bg-[#FDF2F0]/75 px-3 py-1.5 text-[13px] font-medium text-[#0F1B2E]">
                              <Activity className="h-3.5 w-3.5 shrink-0 text-[#D9381E]" />
                              <span>{std.telemetry[locale]}</span>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
