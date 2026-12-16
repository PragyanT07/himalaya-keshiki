import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { resolveMediaUrl } from '../services/api';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { EditableImageSlot } from './EditableImageSlot';
import { EditableTextSlot } from './EditableTextSlot';
import { PhotoPlaceholderFrame } from './PhotoPlaceholderFrame';

interface PrivateExpeditionBannerProps {
  sectionData?: Record<string, unknown>;
}

export const PrivateExpeditionBanner: React.FC<PrivateExpeditionBannerProps> = ({ sectionData }) => {
  const { locale } = useLocale();
  const [overrideUrl, setOverrideUrl] = useState<string | null>(null);

  useEffect(() => {
    setOverrideUrl(null);
  }, [sectionData?.imageUrl]);

  const bannerImgUrl =
    overrideUrl ??
    (typeof sectionData?.imageUrl === 'string' ? sectionData.imageUrl : '');

  const whatsappCustomUrl =
    'https://wa.me/9779749491544?text=' +
    encodeURIComponent(
      locale === 'ja'
        ? '【ヒマラヤ景色 カスタム遠征相談】日程・貸切ガイド・ヘリ下山等のカスタマイズについて相談希望です。'
        : '[Himalaya Keshiki Custom Dispatch] I would like to plan a private or custom-date Himalayan expedition.',
    );

  return (
    <section id="private-expeditions" className="bg-[#F8FAFC] py-16">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-white/10 bg-[#0E1729] text-white shadow-[0_20px_50px_rgba(15,27,46,0.16)] lg:grid-cols-12">
          {/* Left Content */}
          <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-7">
            <EditableTextSlot
              label="Private & Bespoke Banner"
              sectionKey="custom_banner"
              existingData={sectionData}
              fields={[
                { key: 'eyebrowEn', label: 'Eyebrow (EN)', value: String(sectionData?.eyebrowEn ?? 'PRIVATE & BESPOKE EXPEDITIONS') },
                { key: 'titleEn', label: 'Title (EN)', value: String(sectionData?.titleEn ?? 'Planning a Private Group, Heli-Return, or Custom Dates?') },
                { key: 'bodyEn', label: 'Body (EN)', value: String(sectionData?.bodyEn ?? 'Tailored departure dates, dedicated Japanese-speaking Sherpa leaders, or helicopter extraction from Gorakshep—our Thamel dispatch desk crafts custom itineraries within 24 hours.'), multiline: true },
                { key: 'eyebrowJa', label: 'Eyebrow (JA)', value: String(sectionData?.eyebrowJa ?? 'PRIVATE & BESPOKE EXPEDITIONS') },
                { key: 'titleJa', label: 'Title (JA)', value: String(sectionData?.titleJa ?? '貸切グループ・ヘリ下山・カスタム日程のご相談') },
                { key: 'bodyJa', label: 'Body (JA)', value: String(sectionData?.bodyJa ?? 'ご希望の出発日、日本語専属ガイドの確約、ゴラクシェプからのヘリコプター帰還など、タメル拠点のシェルパ・デスクが24時間以内に特別行程をご提案します。'), multiline: true },
              ]}
            >
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D9381E]">
                {locale === 'ja'
                  ? String(sectionData?.eyebrowJa ?? 'PRIVATE & BESPOKE EXPEDITIONS')
                  : String(sectionData?.eyebrowEn ?? 'PRIVATE & BESPOKE EXPEDITIONS')}
              </div>
              <h2
                className={`mt-3 font-medium leading-[1.15] text-white ${
                  locale === 'ja' ? 'font-mincho' : 'font-serif'
                }`}
                style={{ fontSize: 'clamp(2rem, 3.4vw, 2.85rem)' }}
              >
                {locale === 'ja'
                  ? String(sectionData?.titleJa ?? '貸切グループ・ヘリ下山・カスタム日程のご相談')
                  : String(sectionData?.titleEn ?? 'Planning a Private Group, Heli-Return, or Custom Dates?')}
              </h2>
              <p className="mt-4 max-w-xl text-base leading-[1.65] text-slate-300/90">
                {locale === 'ja'
                  ? String(
                      sectionData?.bodyJa ??
                        'ご希望の出発日、日本語専属ガイドの確約、ゴラクシェプからのヘリコプター帰還など、タメル拠点のシェルパ・デスクが24時間以内に特別行程をご提案します。',
                    )
                  : String(
                      sectionData?.bodyEn ??
                        'Tailored departure dates, dedicated Japanese-speaking Sherpa leaders, or helicopter extraction from Gorakshep—our Thamel dispatch desk crafts custom itineraries within 24 hours.',
                    )}
              </p>
            </EditableTextSlot>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <a
                href={whatsappCustomUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-[#16A34A] px-5 py-3 text-[13px] font-semibold text-white shadow-[0_8px_20px_rgba(22,163,74,0.28)] transition-colors hover:bg-[#15803D]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>
                  {locale === 'ja'
                    ? 'WhatsAppでカスタム相談'
                    : 'Plan Custom Trek on WhatsApp'}
                </span>
              </a>

              <Link
                to="/trek/everest-base-camp-kala-patthar"
                className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/[0.06] px-5 py-3 text-[13px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/15"
              >
                <span>
                  {locale === 'ja'
                    ? 'EBC 14日間ドシエを見る'
                    : 'Inspect EBC 14-Day Dossier'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Right Atmospheric Himalayan Peak Photo (or Text Placeholder) */}
          <EditableImageSlot
            label="Custom Expedition Banner Photo"
            targetType="site_section"
            targetId="custom_banner"
            fieldKey="imageUrl"
            slotKind="card"
            currentUrl={bannerImgUrl}
            badgePosition="top-right"
            className="lg:col-span-5"
            onUpdated={(res) => {
              const next = (res.data as Record<string, unknown> | undefined)?.imageUrl;
              if (typeof next === 'string') setOverrideUrl(next);
            }}
          >
            <div className="relative h-full min-h-[240px]">
              {isCustomPhotoUrl(bannerImgUrl) ? (
                <img
                  src={resolveMediaUrl(bannerImgUrl)}
                  alt="Custom Himalayan Expedition"
                  onError={handleImageError}
                  className="h-full w-full object-cover"
                />
              ) : (
                <PhotoPlaceholderFrame
                  title={
                    locale === 'ja'
                      ? 'カスタム・貸切遠征'
                      : 'Private & Bespoke Expeditions'
                  }
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1729] via-[#0E1729]/30 to-transparent lg:bg-gradient-to-r lg:from-[#0E1729] lg:via-[#0E1729]/35 lg:to-transparent" />
            </div>
          </EditableImageSlot>
        </div>
      </div>
    </section>
  );
};
