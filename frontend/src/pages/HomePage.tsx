import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { HeroSkyline } from '../components/HeroSkyline';
import { OmotenashiStrip } from '../components/OmotenashiStrip';
import { ExpeditionShowcase } from '../components/ExpeditionShowcase';
import { AboutKhumbuSection } from '../components/AboutKhumbuSection';
import { RegionsSlider } from '../components/RegionsSlider';
import { FieldEthicsSection } from '../components/FieldEthicsSection';
import { PersonalGuidePanel } from '../components/PersonalGuidePanel';
import { TrekkingJournalSection } from '../components/TrekkingJournalSection';
import { TrekkerStories } from '../components/TrekkerStories';
import { PhotoAlbumsSection } from '../components/PhotoAlbumsSection';
import { PrivateExpeditionBanner } from '../components/PrivateExpeditionBanner';
import { FaqSection } from '../components/FaqSection';
import { useLocale } from '../context/LocaleContext';
import { fetchSiteContent } from '../services/api';
import type { SiteContentResponse } from '../types/api';
import { useDocumentHead } from '../utils/seo';

export const HomePage: React.FC = () => {
  const { locale } = useLocale();
  useDocumentHead(
    locale === 'ja'
      ? 'ヒマラヤ景色 | HIMALAYA KESHIKI — ネパール専門山岳ガイドハウス'
      : 'Himalaya Keshiki | ヒマラヤ景色 — Himalayan Alpinism & Guide House',
    locale === 'ja'
      ? 'カトマンズ・タメル拠点のNMA公認シェルパガイドと歩くエベレスト・アンナプルナ・マナスル遠征。'
      : 'Thamel, Kathmandu alpine guide house offering NMA-certified Sherpa trekking, overland 4WD tours, and scenic Himalayan flights.',
    {
      canonicalPath: '/',
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'TravelAgency',
        name: 'Himalaya Keshiki (ヒマラヤ景色)',
        url: 'https://himalayakeshiki.com/',
        telephone: '+977-985-1184920',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Kwabahal, Thamel Marg, Ward 26',
          addressLocality: 'Kathmandu',
          addressCountry: 'NP',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: 27.715,
          longitude: 85.312,
        },
      },
    },
  );
  const { hash } = useLocation();
  const [siteContent, setSiteContent] = useState<SiteContentResponse | null>(null);

  useEffect(() => {
    fetchSiteContent().then(setSiteContent);
    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ key: string; data: Record<string, unknown> }>).detail;
      if (!detail?.key) return;
      setSiteContent((prev) =>
        prev
          ? {
              ...prev,
              sections: {
                ...prev.sections,
                [detail.key]: detail.data,
              },
            }
          : prev,
      );
    };
    window.addEventListener('hk-site-content-updated', onUpdated);
    return () => window.removeEventListener('hk-site-content-updated', onUpdated);
  }, []);

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace(/^#/, '');
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [hash]);

  return (
    <main>
      <HeroSkyline sectionData={siteContent?.sections.hero} />
      <OmotenashiStrip />
      <ExpeditionShowcase />
      <AboutKhumbuSection sectionData={siteContent?.sections.about_us} />
      <RegionsSlider />
      <FieldEthicsSection sectionData={siteContent?.sections.field_standards} />
      <PersonalGuidePanel />
      <TrekkingJournalSection cmsPosts={siteContent?.journalPosts} />
      <TrekkerStories />
      <PhotoAlbumsSection />
      <PrivateExpeditionBanner sectionData={siteContent?.sections.custom_banner} />
      <FaqSection cmsFaqs={siteContent?.faqs} />
    </main>
  );
};
