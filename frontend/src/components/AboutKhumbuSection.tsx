import React, { useEffect, useState } from 'react';
import { useLocale } from '../context/LocaleContext';
import { resolveMediaUrl } from '../services/api';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { EditableImageSlot } from './EditableImageSlot';
import { EditableTextSlot } from './EditableTextSlot';
import { PhotoPlaceholderFrame } from './PhotoPlaceholderFrame';

interface AboutKhumbuSectionProps {
  sectionData?: Record<string, unknown>;
}

export const AboutKhumbuSection: React.FC<AboutKhumbuSectionProps> = ({ sectionData }) => {
  const { locale, t } = useLocale();
  const [overrideUrl, setOverrideUrl] = useState<string | null>(null);

  useEffect(() => {
    setOverrideUrl(null);
  }, [sectionData?.imageUrl]);

  const aboutImgUrl =
    overrideUrl ??
    (typeof sectionData?.imageUrl === 'string' ? sectionData.imageUrl : '');

  const metrics = [
    {
      value: String(sectionData?.metric1Value ?? '99.2%'),
      label: {
        ja: String(sectionData?.metric1LabelJa ?? '安全登頂・踏破率'),
        en: String(sectionData?.metric1LabelEn ?? 'Summit & Pass Success'),
      },
    },
    {
      value: String(sectionData?.metric2Value ?? '1 : 4'),
      label: {
        ja: String(sectionData?.metric2LabelJa ?? 'NMA公認ガイド比率'),
        en: String(sectionData?.metric2LabelEn ?? 'Sherpa-to-Trekker Ratio'),
      },
    },
    {
      value: String(sectionData?.metric3Value ?? '100%'),
      label: {
        ja: String(sectionData?.metric3LabelJa ?? '現地スタッフ完全保険'),
        en: String(sectionData?.metric3LabelEn ?? 'Insured Local Crew'),
      },
    },
  ];

  return (
    <section
      id="about-khumbu"
      className="border-y border-slate-200/80 bg-[#F4F6F9] py-24 text-[#0F1B2E]"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-12 px-4 sm:px-8 lg:grid-cols-12">
        {/* Left: Field Photography + Floating 17+ Years Badge */}
        <div className="relative lg:col-span-6">
          <EditableImageSlot
            label="About Us · Khumbu Heritage Photo"
            targetType="site_section"
            targetId="about_us"
            fieldKey="imageUrl"
            slotKind="card"
            currentUrl={aboutImgUrl}
            badgePosition="top-right"
            onUpdated={(res) => {
              const next = (res.data as Record<string, unknown> | undefined)?.imageUrl;
              if (typeof next === 'string') setOverrideUrl(next);
            }}
          >
            <div className="relative overflow-hidden rounded-lg border border-slate-200/85 bg-[#0E1729] shadow-[0_12px_36px_rgba(15,27,46,0.08)]">
              {isCustomPhotoUrl(aboutImgUrl) ? (
                <img
                  src={resolveMediaUrl(aboutImgUrl)}
                  alt="Khumbu Alpine Ridge"
                  onError={handleImageError}
                  className="h-[340px] w-full object-cover sm:h-[420px]"
                />
              ) : (
                <div className="h-[340px] w-full sm:h-[420px]">
                  <PhotoPlaceholderFrame title="Khumbu & Thamel Heritage" />
                </div>
              )}
              <div className="tategaki absolute left-4 top-4 rounded-md bg-[#0E1729]/80 px-2 py-3 font-mincho text-xs text-[#E6B85C] backdrop-blur-md">
                クンブの魂・日本のおもてなし
              </div>
            </div>
          </EditableImageSlot>

          <div className="relative z-20 -mt-10 ml-auto mr-4 w-60 rounded-lg border border-white/15 bg-[#0E1729] p-5 text-white shadow-xl sm:mr-8">
            <div className="font-serif text-3xl font-semibold text-[#E6B85C] tabular-nums">
              {String(sectionData?.yearsBadge ?? '17+ Years')}
            </div>
            <div className="mt-1 text-[13px] font-medium uppercase tracking-[0.14em] text-slate-300">
              Khumbu &amp; Thamel Heritage
            </div>
          </div>
        </div>

        {/* Right: Editorial Narrative & 3 Metrics */}
        <div className="lg:col-span-6">
          <EditableTextSlot
            label="About Us · Khumbu Heritage"
            sectionKey="about_us"
            existingData={sectionData}
            fields={[
              { key: 'eyebrowEn', label: 'Eyebrow (EN)', value: String(sectionData?.eyebrowEn ?? 'BORN IN THE KHUMBU · EST. 2009') },
              { key: 'titleEn', label: 'Title (EN)', value: String(sectionData?.titleEn ?? t('aboutTitle')) },
              { key: 'bodyEn', label: 'Body (EN)', value: String(sectionData?.bodyEn ?? t('aboutBody')), multiline: true },
              { key: 'eyebrowJa', label: 'Eyebrow (JA)', value: String(sectionData?.eyebrowJa ?? 'クンブ山群に創業 · 2009年') },
              { key: 'titleJa', label: 'Title (JA)', value: String(sectionData?.titleJa ?? t('aboutTitle')) },
              { key: 'bodyJa', label: 'Body (JA)', value: String(sectionData?.bodyJa ?? t('aboutBody')), multiline: true },
            ]}
          >
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D9381E]">
              {locale === 'ja'
                ? String(sectionData?.eyebrowJa ?? 'クンブ山群に創業 · 2009年')
                : String(sectionData?.eyebrowEn ?? 'BORN IN THE KHUMBU · EST. 2009')}
            </div>
            <h2
              className={`mt-3 font-medium leading-[1.15] text-[#0F1B2E] ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
              style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.25rem)' }}
            >
              {locale === 'ja'
                ? String(sectionData?.titleJa ?? t('aboutTitle'))
                : String(sectionData?.titleEn ?? t('aboutTitle'))}
            </h2>
            <p className="mt-4 text-base leading-[1.65] text-slate-600">
              {locale === 'ja'
                ? String(sectionData?.bodyJa ?? t('aboutBody'))
                : String(sectionData?.bodyEn ?? t('aboutBody'))}
            </p>
          </EditableTextSlot>

          <div className="mt-8 grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200/85 bg-white shadow-[0_4px_20px_rgba(15,27,46,0.04)]">
            {metrics.map((m) => (
              <div key={m.value} className="p-4 sm:p-5">
                <div className="font-serif text-2xl font-semibold text-[#D9381E] tabular-nums sm:text-3xl">
                  {m.value}
                </div>
                <div className="mt-1 text-[13px] font-medium text-slate-600">
                  {m.label[locale]}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
