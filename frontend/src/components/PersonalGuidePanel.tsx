import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, CheckCircle2, MessageCircle, ShieldCheck } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { resolveMediaUrl } from '../services/api';
import type { SherpaGuide } from '../types/expedition';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { EditableImageSlot } from './EditableImageSlot';
import { PhotoPlaceholderFrame } from './PhotoPlaceholderFrame';

interface PersonalGuidePanelProps {
  guide?: SherpaGuide;
  expeditionTitle?: string;
  expeditionSlug?: string;
  embedded?: boolean;
}

const DEFAULT_SPOTLIGHT_GUIDE: SherpaGuide = {
  id: 'guide-pasang-dorjee',
  name: 'Pasang Dorjee Sherpa (パサン・ドルジェ・シェルパ)',
  kanjiOrTitle: 'NMA公認上級山岳ガイド / 日本語堪能',
  nmaLicense: 'NMA #4812',
  languages: { ja: '日本語 · English · Sherpa', en: '日本語 · English · Sherpa' },
  summitRecord: {
    ja: '65回以上のクンブ＆マナスル登頂 · 無事故順応記録100%',
    en: '65+ Khumbu & Manaslu Summits · 100% Safe Acclimatization Record',
  },
  experienceYears: 16,
  bio: {
    ja: 'クンブおよびマナスル山群で65回以上の登頂実績を持ち、WFR（野外救急法）資格と朝夕2回のSpO2モニタリングで確実な高所順応をサポートします。一歩ごとの呼吸を整え、安全で美しい頂へご案内します。',
    en: 'With 65+ Khumbu and Manaslu summits and Wilderness First Responder (WFR) training, he leads unhurried ascents backed by twice-daily SpO2 checks. Every pace is calibrated to your breathing for a safe return.',
  },
  portraitUrl:
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=85',
};

export const PersonalGuidePanel: React.FC<PersonalGuidePanelProps> = ({
  guide = DEFAULT_SPOTLIGHT_GUIDE,
  expeditionTitle,
  expeditionSlug,
  embedded = false,
}) => {
  const { locale, lt } = useLocale();
  const [overridePortrait, setOverridePortrait] = useState<string | null>(null);

  useEffect(() => {
    setOverridePortrait(null);
  }, [guide.portraitUrl, expeditionSlug]);

  const portraitUrl = overridePortrait || guide.portraitUrl;

  const whatsappDirectUrl =
    'https://wa.me/9779851184920?text=' +
    encodeURIComponent(
      locale === 'ja'
        ? `【ヒマラヤ景色 専属ガイド相談】担当ガイド「${guide.name}」さんへ${expeditionTitle ? `（${expeditionTitle}）` : ''}について直接質問があります。`
        : `[Himalaya Keshiki Direct Guide Inquiry] Hello ${guide.name}, I would like to ask about ${expeditionTitle ?? 'an upcoming Himalayan expedition'}.`,
    );

  const lineDirectUrl = 'https://line.me/R/ti/p/@himalayakeshiki';

  const card = (
    <div
      id={embedded ? 'your-guide' : undefined}
      className="scroll-mt-44 rounded-lg border border-slate-200/90 bg-white p-5 shadow-[0_4px_20px_rgba(15,27,46,0.04)] sm:p-6"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        {/* Compact Avatar with subtle Vermilion NMA badge */}
        <EditableImageSlot
          label={`Guide Portrait · ${guide.name}`}
          targetType={expeditionSlug ? 'expedition_guide' : 'site_section'}
          targetId={expeditionSlug || 'about_us'}
          fieldKey={expeditionSlug ? undefined : 'guidePortraitUrl'}
          slotKind="avatar"
          currentUrl={portraitUrl}
          badgePosition="bottom-left"
          onUpdated={(res) => {
            const next =
              (typeof res.photoUrl === 'string' && res.photoUrl) ||
              (typeof (res.data as Record<string, unknown> | undefined)?.guidePortraitUrl === 'string' &&
                ((res.data as Record<string, unknown>).guidePortraitUrl as string));
            if (next) setOverridePortrait(next);
          }}
        >
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg ring-1 ring-slate-200 sm:h-24 sm:w-24">
            {isCustomPhotoUrl(portraitUrl) ? (
              <img
                src={resolveMediaUrl(portraitUrl)}
                alt={guide.name}
                onError={handleImageError}
                className="h-full w-full object-cover"
              />
            ) : (
              <PhotoPlaceholderFrame compact variant="light" />
            )}
            <span className="absolute -bottom-1.5 -right-1.5 inline-flex items-center gap-1 rounded bg-[#D9381E] px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-white shadow-sm">
              NMA
            </span>
          </div>
        </EditableImageSlot>

        {/* Right Compact Editorial Content */}
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#D9381E]">
            {locale === 'ja'
              ? 'YOUR PERSONAL EXPEDITION LEADER · 専属ガイド'
              : 'YOUR PERSONAL EXPEDITION LEADER'}
          </div>

          {/* Name + License + Languages on one clean row */}
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[#0F1B2E]">
            <h3
              className={`text-xl font-semibold sm:text-[22px] ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              }`}
            >
              {guide.name}
            </h3>
            <span className="text-slate-300">·</span>
            <span className="text-[13px] font-semibold text-[#D9381E]">
              {guide.nmaLicense}
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-[13px] font-medium text-slate-600">
              {lt(guide.languages)}
            </span>
          </div>

          {/* Concise 2-sentence bio */}
          <p className="line-clamp-2 text-[15px] leading-relaxed text-slate-600">
            {lt(guide.bio)}
          </p>

          {/* Compact Footer Bar: Credential Pills + Inline Message Guide Link */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200/80 bg-[#F8FAFC] px-2.5 py-1 text-[13px] font-medium text-[#0F1B2E]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#D9381E]" />
                <span>{locale === 'ja' ? '65回以上の登頂実績' : '65+ Summits'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200/80 bg-[#F8FAFC] px-2.5 py-1 text-[13px] font-medium text-[#0F1B2E]">
                <Award className="h-3.5 w-3.5 text-[#9A6B16]" />
                <span>{locale === 'ja' ? 'WFR 野外救急資格' : 'WFR Certified'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200/80 bg-[#F8FAFC] px-2.5 py-1 text-[13px] font-medium text-[#0F1B2E]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>{locale === 'ja' ? '朝夕 SpO2 測定' : 'Twice-Daily SpO2'}</span>
              </span>
            </div>

            <div className="flex items-center gap-3">
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#D9381E] transition-colors hover:text-[#B91C1C]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{locale === 'ja' ? 'ガイドに相談' : 'Message Guide'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <span className="text-slate-300">|</span>
              <a
                href={lineDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[13px] font-medium text-slate-600 transition-colors hover:text-[#0F1B2E]"
              >
                LINE
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (embedded) {
    return card;
  }

  return (
    <section id="personal-guide" className="bg-[#F8FAFC] py-12 text-[#0F1B2E]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">{card}</div>
    </section>
  );
};
