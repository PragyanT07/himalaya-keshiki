import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { fetchCategories, fetchExpeditions, fetchRegions, resolveMediaUrl } from '../services/api';
import type { CatalogCategoryRecord, Expedition, RegionMeta } from '../types/api';
import { handleImageError, isCustomPhotoUrl } from '../utils/media';
import { fromPrice } from '../utils/pricing';
import { PhotoPlaceholderFrame } from './PhotoPlaceholderFrame';

type DropdownKey = 'trekking' | 'activities' | 'company' | null;

const ATLAS_REGION_GROUPS: { id: string; labelJa: string; labelEn: string }[] = [
  { id: 'everest', labelJa: 'エベレスト / クンブ山群', labelEn: 'Everest / Khumbu' },
  { id: 'annapurna', labelJa: 'アンナプルナ山群', labelEn: 'Annapurna Massif' },
  { id: 'langtang', labelJa: 'ランタン谷', labelEn: 'Langtang Valley' },
  { id: 'manaslu', labelJa: 'マナスル & ムスタン', labelEn: 'Manaslu & Mustang' },
];

export const Navbar: React.FC = () => {
  const { locale, currency, toggleLocale, toggleCurrency, t, lt, formatPrice } = useLocale();
  const [openMenu, setOpenMenu] = useState<DropdownKey>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expeditions, setExpeditions] = useState<Expedition[]>([]);
  const [regions, setRegions] = useState<RegionMeta[]>([]);
  const [categories, setCategories] = useState<CatalogCategoryRecord[]>([]);
  const [activeRegion, setActiveRegion] = useState<string>('everest');
  const [previewTrek, setPreviewTrek] = useState<Expedition | null>(null);
  const [mobileExpandedRegion, setMobileExpandedRegion] = useState<string | null>('everest');

  const navRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    fetchExpeditions().then((list) => {
      setExpeditions(list);
      if (list.length > 0) setPreviewTrek(list[0]);
    });
    fetchRegions().then(setRegions);
    fetchCategories().then((cats) => {
      setCategories(cats);
      const firstMassif = cats.find((c) => c.groupType === 'trekking-massif');
      if (firstMassif) {
        setActiveRegion(firstMassif.slug);
        setMobileExpandedRegion(firstMassif.slug);
      }
    });
  }, []);

  const trekkingMassifs =
    categories.filter((c) => c.groupType === 'trekking-massif').length > 0
      ? categories.filter((c) => c.groupType === 'trekking-massif').map((c) => ({
          id: c.slug,
          labelJa: c.nameJa,
          labelEn: c.nameEn,
          subtitle: locale === 'ja' ? c.subtitleJa || c.subtitleEn : c.subtitleEn,
        }))
      : ATLAS_REGION_GROUPS.map((g) => ({
          id: g.id,
          labelJa: g.labelJa,
          labelEn: g.labelEn,
          subtitle: regions.find((r) => r.id === g.id)?.altitudeRange ?? '',
        }));

  const activityCategories = categories.filter((c) => c.groupType === 'activity-category');

  const filteredTreks = expeditions.filter((e) => e.region === activeRegion);

  useEffect(() => {
    const first = expeditions.find((e) => e.region === activeRegion);
    if (first) setPreviewTrek(first);
  }, [activeRegion, expeditions]);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const handleAnchorJump = (id: string) => {
    setOpenMenu(null);
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate(`/#${id}`);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const activitiesItems = [
    {
      title: { ja: 'ティーハウス・トレッキング', en: 'Teahouse Trekking' },
      desc: {
        ja: '木造山小屋と温かい食事で巡る王道ヒマラヤ縦走',
        en: 'Curated alpine lodges along Khumbu, Annapurna & Langtang',
      },
      action: () => handleAnchorJump('expeditions'),
    },
    {
      title: { ja: '6,000m峰ピーク・クライミング', en: 'Peak Climbing (6,000m+)' },
      desc: {
        ja: 'アイランドピーク・メラピーク等の公認ガイド登攀',
        en: 'NMA-guided ascents of Island Peak, Mera & Lobuche East',
      },
      action: () => navigate('/trek/gokyo-lakes-cho-la-pass'),
    },
    {
      title: { ja: 'エベレスト・ヘリコプター遊覧', en: 'Everest Helicopter Tours' },
      desc: {
        ja: 'カトマンズ発着・カラパタール展望フライト',
        en: 'Private charter & Gorakshep heli-return logistics',
      },
      action: () => handleAnchorJump('private-expeditions'),
    },
    {
      title: { ja: 'ジャングルサファリ & 世界遺産', en: 'Jungle Safari & Heritage' },
      desc: {
        ja: 'チトワン国立公園とカトマンズ盆地の文化巡礼',
        en: 'Chitwan wildlife reserves & Kathmandu Durbar Squares',
      },
      action: () => handleAnchorJump('regions-slider'),
    },
  ];

  const companyItems = [
    {
      title: { ja: 'ヒマラヤ景色について', en: 'About Himalaya Keshiki' },
      action: () => handleAnchorJump('about-khumbu'),
    },
    {
      title: { ja: 'NMA公認シェルパ・リーダー陣', en: 'Our Sherpa Leaders' },
      action: () => navigate('/trek/everest-base-camp-kala-patthar#guide-dossier'),
    },
    {
      title: { ja: '遠征写真アルバム', en: 'Expedition Photo Albums' },
      action: () => handleAnchorJump('photo-albums'),
    },
    {
      title: { ja: '踏破者レビュー (4.95/5)', en: 'Traveler Reviews (4.95/5)' },
      action: () => handleAnchorJump('trekker-stories'),
    },
  ];

  return (
    <>
      <div ref={navRef} className="sticky top-0 z-[60]">
        {/* Urushi & Gold-Leaf Top Dispatch Strip */}
        <div className="border-b border-[#C69214]/20 bg-[#07090E]/95 px-4 py-2 text-[13px] text-slate-300 sm:px-8">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
            {/* Left Dispatch Info */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-slate-200">
                <ShieldCheck className="h-3.5 w-3.5 text-[#C69214]" />
                <span>
                  {locale === 'ja' ? 'ネパール政府・TAAN公認' : 'Nepal Gov. & TAAN Certified'}
                </span>
              </span>
              <span className="hidden text-[#C69214]/50 md:inline">｜</span>
              <span className="hidden items-center gap-1 text-slate-300 md:inline-flex">
                <MapPin className="h-3.5 w-3.5 text-[#C69214]" />
                <span>Thamel, Kathmandu</span>
              </span>
            </div>

            {/* Right Dispatch Actions & Compact Pill Toggles */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="hidden items-center gap-1.5 text-slate-300 lg:inline-flex">
                <Phone className="h-3.5 w-3.5 text-[#C69214]" />
                <span>+977 985-1184920 (24/7 Sherpa Desk)</span>
              </span>
              <span className="hidden text-[#C69214]/50 lg:inline">｜</span>
              <a
                href="https://wa.me/9779851184920"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden items-center gap-1.5 text-slate-200 transition-colors hover:text-[#C69214] sm:inline-flex"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#C69214]" />
                <span>WhatsApp</span>
              </a>
              <span className="hidden text-[#C69214]/50 sm:inline">｜</span>

              {/* Compact Pill Switcher */}
              <div className="flex items-center rounded-md border border-white/16 bg-white/5 px-1.5 py-0.5 backdrop-blur-md">
                <button
                  type="button"
                  onClick={toggleLocale}
                  aria-label="Toggle language"
                  className="rounded-md px-2 py-0.5 text-[13px] font-medium text-slate-200 transition-colors hover:text-[#C69214]"
                >
                  <span className={locale === 'ja' ? 'text-[#C69214]' : 'opacity-65'}>
                    日本語
                  </span>
                  <span className="mx-1 text-white/25">|</span>
                  <span className={locale === 'en' ? 'text-[#C69214]' : 'opacity-65'}>EN</span>
                </button>
                <span className="h-3 w-[1px] bg-white/15" />
                <button
                  type="button"
                  onClick={toggleCurrency}
                  aria-label="Toggle currency"
                  className="rounded-md px-2 py-0.5 text-[13px] font-medium text-slate-200 transition-colors hover:text-[#C69214]"
                >
                  <span className={currency === 'JPY' ? 'text-[#C69214]' : 'opacity-65'}>
                    ¥ JPY
                  </span>
                  <span className="mx-1 text-white/25">|</span>
                  <span className={currency === 'USD' ? 'text-[#C69214]' : 'opacity-65'}>
                    $ USD
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Header */}
        <header className="border-b border-white/10 bg-[#080B12]/85 backdrop-blur-xl">
          <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-4 sm:px-8">
            {/* Brand Hanko Seal + Editorial Wordmark */}
            <Link to="/" className="group flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#D9381E] font-mincho text-lg font-semibold text-[#F8FAFC] shadow-sm transition-transform duration-300 group-hover:scale-105">
                山
              </div>
              <div className="leading-none">
                <div className="font-serif text-xl font-medium tracking-[0.06em] text-[#F8FAFC]">
                  Himalaya Keshiki
                </div>
                <div className="mt-1 font-mincho text-[13px] tracking-[0.22em] text-[#C69214]">
                  ヒマラヤ景色
                </div>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden items-center gap-2 lg:flex xl:gap-4">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'trekking' ? null : 'trekking')}
                aria-expanded={openMenu === 'trekking'}
                className={`flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-[13px] font-medium transition-all duration-200 ${
                  openMenu === 'trekking'
                    ? 'border-[#C69214]/60 bg-[#131C31] text-[#C69214]'
                    : 'border-white/16 bg-white/5 text-slate-100 hover:border-[#C69214]/50 hover:bg-white/10'
                }`}
              >
                <span>{t('navTrekking')}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    openMenu === 'trekking' ? 'rotate-180 text-[#C69214]' : ''
                  }`}
                />
              </button>

              {/* Activities Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === 'activities' ? null : 'activities')}
                  aria-expanded={openMenu === 'activities'}
                  className="flex items-center gap-1 rounded-md px-3 py-2 text-[13px] font-medium text-slate-200 transition-colors hover:bg-white/5 hover:text-[#C69214]"
                >
                  <span>{t('navActivities')}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      openMenu === 'activities' ? 'rotate-180 text-[#C69214]' : ''
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {openMenu === 'activities' && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="absolute left-0 top-full mt-3 w-80 overflow-hidden rounded-lg border border-white/15 bg-[#0D1626]/95 p-2 shadow-2xl backdrop-blur-xl"
                    >
                      {activitiesItems.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            item.action();
                          }}
                          className="block w-full rounded-md p-3 text-left transition-colors hover:bg-white/10"
                        >
                          <div className="text-[13px] font-semibold text-[#F8FAFC]">
                            {lt(item.title)}
                          </div>
                          <div className="mt-1 text-xs text-slate-400">{lt(item.desc)}</div>
                        </button>
                      ))}

                      {activityCategories.length > 0 ? (
                        <div className="mt-2 max-h-64 space-y-2 overflow-y-auto border-t border-white/10 pt-2">
                          {activityCategories.map((actCat) => {
                            const matched = expeditions.filter(
                              (e) => e.category === actCat.slug || e.region === actCat.slug,
                            );
                            return (
                              <div key={actCat.id} className="space-y-0.5">
                                <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#C69214]">
                                  {locale === 'ja' ? actCat.nameJa : actCat.nameEn}
                                </div>
                                {matched.length === 0 ? (
                                  <div className="px-3 py-1 text-xs text-slate-500">
                                    {locale === 'ja' ? '準備中' : 'No routes yet'}
                                  </div>
                                ) : (
                                  matched.map((exp) => (
                                    <Link
                                      key={exp.id}
                                      to={`/trek/${exp.slug}`}
                                      onClick={() => setOpenMenu(null)}
                                      className="flex items-center justify-between rounded-md px-3 py-1.5 text-left text-[13px] text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                                    >
                                      <span className="truncate pr-2">{lt(exp.title)}</span>
                                    </Link>
                                  ))
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        expeditions.filter(
                          (e) =>
                            e.navGroup &&
                            e.navGroup !== 'Trekking in Nepal',
                        ).length > 0 && (
                          <div className="mt-2 border-t border-white/10 pt-2">
                            <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#C69214]">
                              {locale === 'ja'
                                ? 'ジープ・遊覧飛行・文化ツアー'
                                : 'Jeep, Flight & Cultural Tours'}
                            </div>
                            {expeditions
                              .filter(
                                (e) =>
                                  e.navGroup && e.navGroup !== 'Trekking in Nepal',
                              )
                              .map((exp) => (
                                <Link
                                  key={exp.id}
                                  to={`/trek/${exp.slug}`}
                                  onClick={() => setOpenMenu(null)}
                                  className="flex items-center justify-between rounded-md px-3 py-2 text-left text-[13px] text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                                >
                                  <span className="truncate pr-2">{lt(exp.title)}</span>
                                  <span className="shrink-0 text-[11px] text-[#C69214]">
                                    {exp.navGroup}
                                  </span>
                                </Link>
                              ))}
                          </div>
                        )
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Company Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === 'company' ? null : 'company')}
                  aria-expanded={openMenu === 'company'}
                  className="flex items-center gap-1 rounded-md px-3 py-2 text-[13px] font-medium text-slate-200 transition-colors hover:bg-white/5 hover:text-[#C69214]"
                >
                  <span>{t('navCompany')}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      openMenu === 'company' ? 'rotate-180 text-[#C69214]' : ''
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {openMenu === 'company' && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="absolute left-0 top-full mt-3 w-64 overflow-hidden rounded-lg border border-white/15 bg-[#0D1626]/95 p-2 shadow-2xl backdrop-blur-xl"
                    >
                      {companyItems.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            item.action();
                          }}
                          className="block w-full rounded-md px-3 py-2.5 text-left text-[13px] font-medium text-slate-100 transition-colors hover:bg-white/10 hover:text-[#C69214]"
                        >
                          {lt(item.title)}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="button"
                onClick={() => handleAnchorJump('travel-journal')}
                className="rounded-md px-3 py-2 text-[13px] font-medium text-slate-200 transition-colors hover:bg-white/5 hover:text-[#C69214]"
              >
                {t('navJournal')}
              </button>

              <button
                type="button"
                onClick={() => handleAnchorJump('faqs')}
                className="rounded-md px-3 py-2 text-[13px] font-medium text-slate-200 transition-colors hover:bg-white/5 hover:text-[#C69214]"
              >
                {t('navFaqs')}
              </button>

              <Link
                to={expeditions[0] ? `/trek/${expeditions[0].slug}` : '/#expeditions'}
                className="shrink-0 whitespace-nowrap rounded-md bg-[#D9381E] px-3 py-2 text-[13px] font-medium text-[#F8FAFC] shadow-[0_6px_20px_rgba(217,56,30,0.3)] transition-all duration-200 hover:bg-[#B91C1C] xl:px-4"
              >
                {t('navQuickEbc')}
              </Link>
            </nav>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-md border border-white/16 bg-white/5 text-[#F8FAFC] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Viewport-Safe Centered 3-Pane Expedition Atlas (Desktop) */}
        <AnimatePresence>
          {openMenu === 'trekking' && (
            <div className="fixed left-1/2 top-[110px] z-[70] hidden w-[min(94vw,1160px)] -translate-x-1/2 lg:block">
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="w-full overflow-hidden rounded-lg border border-white/15 bg-[#0D1626]/95 shadow-2xl backdrop-blur-xl"
              >
                <div className="grid grid-cols-12 divide-x divide-white/10">
                  {/* Column 1: Regions */}
                  <div className="col-span-4 p-6">
                    <div className="mb-4 text-xs font-medium tracking-wider text-[#C69214]">
                      {t('atlasRegions')}
                    </div>
                    <div className="space-y-1.5">
                      {trekkingMassifs.map((grp) => {
                        const meta = regions.find((r) => r.id === grp.id);
                        const active = grp.id === activeRegion;
                        return (
                          <button
                            key={grp.id}
                            type="button"
                            onMouseEnter={() => setActiveRegion(grp.id)}
                            onClick={() => setActiveRegion(grp.id)}
                            className={`flex w-full items-center justify-between rounded-md border px-3.5 py-3 text-left transition-colors ${
                              active
                                ? 'border-[#C69214]/60 bg-white/10 text-[#F8FAFC]'
                                : 'border-transparent text-slate-300 hover:bg-white/5'
                            }`}
                          >
                            <div>
                              <div className="text-sm font-medium">
                                {locale === 'ja' ? grp.labelJa : grp.labelEn}
                              </div>
                              <div className="mt-0.5 text-xs text-[#C69214]">
                                {grp.subtitle || meta?.altitudeRange || ''}
                              </div>
                            </div>
                            <span className="font-mincho text-xs text-slate-400">
                              {meta?.kanji ?? ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Column 2: Filtered Treks */}
                  <div className="col-span-4 p-6">
                    <div className="mb-4 text-xs font-medium tracking-wider text-[#C69214]">
                      {t('atlasRoutes')}
                    </div>
                    <div className="space-y-2.5">
                      {filteredTreks.length === 0 ? (
                        <div className="rounded-md border border-white/10 bg-white/5 p-4 text-center text-sm text-slate-400">
                          {locale === 'ja'
                            ? 'この山域のコースは現在準備中です。'
                            : 'Routes in this corridor are currently being prepared.'}
                        </div>
                      ) : (
                      filteredTreks.map((trek) => {
                        const selected = previewTrek?.id === trek.id;
                        return (
                          <Link
                            key={trek.id}
                            to={`/trek/${trek.slug}`}
                            onMouseEnter={() => setPreviewTrek(trek)}
                            className={`block rounded-md border p-3.5 transition-colors ${
                              selected
                                ? 'border-[#C69214]/60 bg-white/10'
                                : 'border-white/10 bg-white/5 hover:border-white/25'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-sm font-medium leading-snug text-[#F8FAFC]">
                                {lt(trek.title)}
                              </h4>
                              <span className="shrink-0 rounded-md bg-[#D9381E]/20 px-2 py-0.5 text-[13px] font-medium text-[#F8FAFC]">
                                {trek.grade}
                              </span>
                            </div>
                            <div className="mt-2 flex items-center gap-3 text-[13px] text-slate-300">
                              <span>{trek.maxAltitudeM.toLocaleString()}m</span>
                              <span>·</span>
                              <span>
                                {trek.durationDays === 1
                                  ? locale === 'ja'
                                    ? '1 日間'
                                    : '1 DAY'
                                  : locale === 'ja'
                                    ? `${trek.durationDays} 日間`
                                    : `${trek.durationDays} DAYS`}
                              </span>
                              <span>·</span>
                              <span className="text-[#C69214]">
                                {formatPrice(
                                  fromPrice(trek).usd,
                                  fromPrice(trek).jpy,
                                )}
                              </span>
                            </div>
                          </Link>
                        );
                      })
                      )}
                    </div>
                  </div>

                  {/* Column 3: Live Base Camp Preview */}
                  {previewTrek ? (
                  <div className="col-span-4 flex flex-col justify-between bg-[#080B12]/55 p-6">
                    <div>
                      <div className="mb-3 text-xs font-medium tracking-wider text-[#C69214]">
                        {t('atlasPreview')}
                      </div>
                      <div className="relative h-40 w-full overflow-hidden rounded-md border border-white/16">
                        {isCustomPhotoUrl(previewTrek.heroImage) ? (
                          <img
                            src={resolveMediaUrl(previewTrek.heroImage)}
                            alt={lt(previewTrek.title)}
                            onError={handleImageError}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <PhotoPlaceholderFrame title={lt(previewTrek.title)} />
                        )}
                        <div className="absolute bottom-2 left-2 rounded-md bg-[#080B12]/80 px-2.5 py-1 text-[13px] text-[#C69214] backdrop-blur-sm">
                          {previewTrek.gpsCoordinates}
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="rounded-md border border-white/16 bg-white/5 px-2.5 py-0.5 text-[13px] text-[#C69214]">
                          {lt(previewTrek.kigoBadge)}
                        </span>
                        <span className="text-[13px] text-slate-300">
                          {previewTrek.maxAltitudeM.toLocaleString()}m
                        </span>
                      </div>
                      <p className="mt-2.5 line-clamp-2 text-[15px] leading-relaxed text-slate-300">
                        {lt(previewTrek.subtitle)}
                      </p>
                    </div>

                    <Link
                      to={`/trek/${previewTrek.slug}`}
                      className="mt-4 flex items-center justify-between rounded-md bg-[#D9381E] px-4 py-2.5 text-[13px] font-medium text-[#F8FAFC] transition-colors hover:bg-[#B91C1C]"
                    >
                      <span>{t('atlasOpenDossier')}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                  ) : (
                  <div className="col-span-4 flex flex-col justify-center bg-[#080B12]/55 p-6">
                    <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C69214]">
                      {locale === 'ja' ? '遠征アーカイブ' : 'EXPEDITION ARCHIVE'}
                    </div>
                    <p className="mt-2 font-serif text-xl text-white">
                      {locale === 'ja'
                        ? '2027年 ヒマラヤ遠征記録 — 準備中'
                        : '2027 Himalayan Dossiers — Preparing Field Ledgers'}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      {locale === 'ja'
                        ? 'ルート詳細は現在公開準備中です。'
                        : 'Published routes will appear here automatically.'}
                    </p>
                  </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Full-Height Slide-Over Drawer (< lg) */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-[#080B12]/80 backdrop-blur-sm lg:hidden"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="ml-auto flex h-full w-full max-w-sm flex-col justify-between overflow-y-auto border-l border-white/12 bg-[#080B12] p-6"
            >
              <div>
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D9381E] font-mincho text-sm font-semibold text-[#F8FAFC]">
                      山
                    </span>
                    <span className="font-serif text-lg font-medium text-[#F8FAFC]">
                      Himalaya Keshiki
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="rounded-xl border border-white/15 p-2 text-[#F8FAFC]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Language & Currency Switchers */}
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={toggleLocale}
                    className="rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-medium text-[#F8FAFC]"
                  >
                    {locale === 'ja' ? '日本語 (Active)' : 'Switch to 日本語'}
                  </button>
                  <button
                    type="button"
                    onClick={toggleCurrency}
                    className="rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-medium text-[#C69214]"
                  >
                    {currency === 'JPY' ? '¥ JPY' : '$ USD'}
                  </button>
                </div>

                {/* Accordion Region Menus */}
                <div className="mt-6 space-y-2">
                  <div className="text-xs font-medium tracking-wider text-[#C69214]">
                    {t('navTrekking')}
                  </div>
                  {trekkingMassifs.map((grp) => {
                    const meta = regions.find((r) => r.id === grp.id);
                    const isOpen = mobileExpandedRegion === grp.id;
                    const treks = expeditions.filter((e) => e.region === grp.id);
                    return (
                      <div
                        key={grp.id}
                        className="overflow-hidden rounded-xl border border-white/12 bg-white/5"
                      >
                        <button
                          type="button"
                          onClick={() => setMobileExpandedRegion(isOpen ? null : grp.id)}
                          className="flex w-full items-center justify-between px-3.5 py-3 text-left"
                        >
                          <div>
                            <div className="text-sm font-medium text-[#F8FAFC]">
                              {locale === 'ja' ? grp.labelJa : grp.labelEn}
                            </div>
                            <div className="text-[13px] text-[#C69214]">
                              {grp.subtitle || meta?.altitudeRange || ''}
                            </div>
                          </div>
                          <ChevronDown
                            className={`h-4 w-4 text-[#C69214] transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="space-y-1 border-t border-white/10 px-3 py-2">
                            {treks.map((trek) => (
                              <Link
                                key={trek.id}
                                to={`/trek/${trek.slug}`}
                                className="flex items-center justify-between py-2 text-xs text-slate-200 hover:text-[#C69214]"
                              >
                                <span className="pr-2">{lt(trek.title)}</span>
                                <span className="shrink-0 text-[13px] text-[#C69214]">
                                  {trek.maxAltitudeM}m
                                </span>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Quick Section Links */}
                <div className="mt-6 space-y-2 border-t border-white/10 pt-4">
                  <button
                    type="button"
                    onClick={() => handleAnchorJump('about-khumbu')}
                    className="block w-full py-1.5 text-left text-sm text-slate-200"
                  >
                    {t('navCompany')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAnchorJump('travel-journal')}
                    className="block w-full py-1.5 text-left text-sm text-slate-200"
                  >
                    {t('navJournal')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAnchorJump('photo-albums')}
                    className="block w-full py-1.5 text-left text-sm text-slate-200"
                  >
                    {t('albumsTitle')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAnchorJump('faqs')}
                    className="block w-full py-1.5 text-left text-sm text-slate-200"
                  >
                    {t('navFaqs')}
                  </button>
                </div>
              </div>

              <div className="mt-6 border-t border-white/10 pt-4 text-xs text-slate-400">
                Thamel, Kathmandu · Nepal
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
