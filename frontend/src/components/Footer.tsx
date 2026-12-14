import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { MapPin, MessageCircle, Send } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { fetchExpeditions, fetchSiteContent, subscribeNewsletter } from '../services/api';
import type { Expedition } from '../types/api';

export const Footer: React.FC = () => {
  const { locale, t, lt } = useLocale();
  const [email, setEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [expeditions, setExpeditions] = useState<Expedition[]>([]);
  const [footerContact, setFooterContact] = useState<Record<string, unknown>>({});

  useEffect(() => {
    fetchExpeditions().then(setExpeditions);
    fetchSiteContent()
      .then((res) => {
        if (res?.sections?.footer_contact) {
          setFooterContact(res.sections.footer_contact);
        }
      })
      .catch(() => {});
  }, []);

  const location = useLocation();
  const navigate = useNavigate();

  const fStr = (key: string, fallback: string) =>
    typeof footerContact[key] === 'string' && (footerContact[key] as string).trim()
      ? (footerContact[key] as string)
      : fallback;

  const waDigits = fStr('whatsappNumber', '9779851184920').replace(/[^\d]/g, '') || '9779851184920';
  const whatsappUrl =
    `https://wa.me/${waDigits}?text=` +
    encodeURIComponent(
      'Hello Himalaya Keshiki (ヒマラヤ景色), I would like to inquire about a 2027 Himalayan expedition.',
    );
  const lineHandle = fStr('lineHandle', '@himalayakeshiki').replace(/^@/, '');
  const lineUrl = `https://line.me/R/ti/p/@${lineHandle}`;

  const flagshipRoutes = expeditions.slice(0, 5);

  const handleAnchor = (id: string) => {
    if (location.pathname !== '/') {
      navigate(`/#${id}`);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || subscribing) return;
    setSubscribing(true);
    await subscribeNewsletter({ email, locale });
    setSubscribing(false);
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="relative bg-[#F8FAFC] text-white">
      {/* Original Japanese-Himalayan Alpine & Heritage Skyline */}
      <div className="pointer-events-none relative w-full overflow-hidden leading-none">
        <svg
          viewBox="0 0 1440 170"
          preserveAspectRatio="none"
          className="block h-28 w-full sm:h-40"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="footerSkyDome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#DCE4F0" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#BAC8DC" stopOpacity="0.12" />
            </linearGradient>
            <linearGradient id="footerRidgeBack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94A9C4" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#1A2942" stopOpacity="0.65" />
            </linearGradient>
          </defs>

          {/* Soft Alpine Sky Halo & Hanko Sun Disc */}
          <ellipse cx="720" cy="175" rx="520" ry="150" fill="url(#footerSkyDome)" />
          <circle cx="965" cy="58" r="22" fill="#D9381E" fillOpacity="0.18" />
          <circle cx="965" cy="58" r="14" fill="#D9381E" fillOpacity="0.35" />

          {/* Distant Himalayan Snow Massif */}
          <path
            d="M0 165 L95 108 L185 136 L305 74 L420 124 L540 62 L645 118 L720 82 L820 128 L930 68 L1045 122 L1170 72 L1295 126 L1385 96 L1440 128 L1440 170 L0 170 Z"
            fill="url(#footerRidgeBack)"
          />

          {/* Foreground Kathmandu Stupa, Pagoda, Torii & Valley Silhouette */}
          <path
            d="M0 170 L0 148 L70 148 L95 122 L120 148 L175 148 L175 130 L165 130 L185 112 L205 130 L195 130 L195 148 L255 148 L268 92 L276 92 L288 148 L340 148 L340 128 L330 128 L352 110 L374 128 L364 128 L364 148 L430 148 L430 132 L422 132 L442 118 L462 132 L454 132 L454 148 L545 148 Q575 118 625 118 L632 95 L636 86 L640 95 L647 118 Q697 118 727 148 L810 148 L810 116 L794 116 L816 102 L800 102 L822 88 L844 102 L828 102 L850 116 L834 116 L834 148 L920 148 L920 112 L912 112 L912 106 L978 106 L978 112 L970 112 L970 148 L958 148 L958 118 L932 118 L932 148 L1040 148 L1040 126 L1026 126 L1052 108 L1036 108 L1062 90 L1088 108 L1072 108 L1098 126 L1084 126 L1084 148 L1165 148 L1165 110 L1148 110 L1176 94 L1156 94 L1184 78 L1166 78 L1194 62 L1222 78 L1204 78 L1232 94 L1212 94 L1240 110 L1223 110 L1223 148 L1315 148 L1315 130 L1348 118 L1382 130 L1382 148 L1440 148 L1440 170 Z"
            fill="#0C1628"
          />

          {/* Subtle Prayer Flag Lines from Stupa Spire */}
          <path
            d="M636 88 Q565 115 485 145 M636 88 Q710 115 790 145"
            fill="none"
            stroke="#C69214"
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        </svg>
      </div>

      {/* Main Deep Alpine Indigo Footer Canvas */}
      <div className="bg-gradient-to-b from-[#0C1628] via-[#091120] to-[#070D18] pt-8 pb-14">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          {/* Top Location Tag & Newsletter Strip */}
          <div className="mb-12 flex flex-col justify-between gap-6 border-b border-white/10 pb-10 lg:flex-row lg:items-center">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E6B85C]">
                {locale === 'ja' ? 'カトマンズ · ネパール' : 'KATHMANDU · NEPAL · 27°42′N 85°18′E'}
              </div>
              <p className="mt-1.5 font-serif text-2xl font-medium text-white">
                {locale === 'ja'
                  ? '季節の出発日程とトレイル速報をお届け'
                  : 'Seasonal departures & Himalayan trail notes'}
              </p>
            </div>

            {subscribed ? (
              <div className="rounded-md border border-[#E6B85C]/40 bg-white/[0.06] px-4 py-2.5 text-sm text-[#E6B85C]">
                {locale === 'ja'
                  ? 'ご登録ありがとうございます。'
                  : 'Subscribed to seasonal trail & permit updates.'}
              </div>
            ) : (
              <form onSubmit={handleNewsletter} className="flex w-full max-w-md gap-2.5">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={locale === 'ja' ? 'メールアドレスを入力' : 'Your email address'}
                  aria-label="Newsletter email"
                  className="w-full rounded-md border border-white/15 bg-[#121F36] px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#E6B85C] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Subscribe"
                  className="inline-flex shrink-0 items-center gap-2 rounded-md bg-[#D9381E] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#B91C1C]"
                >
                  <span>{locale === 'ja' ? '登録' : 'Subscribe'}</span>
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            )}
          </div>

          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            {/* Brand Column */}
            <div className="md:col-span-4">
              <Link to="/" className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#D9381E] font-mincho text-lg font-semibold text-white">
                  山
                </div>
                <div className="leading-none">
                  <div className="font-serif text-xl font-medium tracking-[0.06em] text-white">
                    Himalaya Keshiki
                  </div>
                  <div className="mt-1 font-mincho text-[13px] tracking-[0.22em] text-[#E6B85C]">
                    ヒマラヤ景色
                  </div>
                </div>
              </Link>

              <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-slate-300">
                {t('footerTagline')}
              </p>
            </div>

          {/* Everest Region Links */}
          <div className="md:col-span-3">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              {locale === 'ja' ? 'エベレスト山域・主要ルート' : 'Everest & Flagship Routes'}
            </div>
            <ul className="mt-4 space-y-2">
              {flagshipRoutes.length === 0 ? (
                <li className="border-b border-white/10 py-2 text-[13px] text-slate-400">
                  {locale === 'ja'
                    ? '2027年 主要ルート準備中'
                    : '2027 Flagship Dossiers — Preparing'}
                </li>
              ) : (
                flagshipRoutes.map((exp) => (
                <li key={exp.id}>
                  <Link
                    to={`/trek/${exp.slug}`}
                    className="flex items-center justify-between border-b border-white/10 py-2 text-[13px] text-slate-300 transition-colors hover:text-[#E6B85C]"
                  >
                    <span className="pr-2">{lt(exp.title)}</span>
                    <span className="shrink-0 text-[13px] text-slate-400 tabular-nums">
                      {exp.maxAltitudeM.toLocaleString()}m
                    </span>
                  </Link>
                </li>
              ))
              )}
            </ul>
          </div>

          {/* Company Links */}
          <div className="md:col-span-2">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              {t('navCompany')}
            </div>
            <ul className="mt-4 space-y-2.5 text-left text-[13px] text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => handleAnchor('about-khumbu')}
                  className="text-left hover:text-[#E6B85C]"
                >
                  {locale === 'ja' ? 'ヒマラヤ景色について' : 'About Our House'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleAnchor('field-ethics')}
                  className="text-left hover:text-[#E6B85C]"
                >
                  {t('navStandards')}
                </button>
              </li>
              <li>
                <Link to="/blog" className="text-left hover:text-[#E6B85C]">
                  {t('navJournal')}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleAnchor('photo-albums')}
                  className="text-left hover:text-[#E6B85C]"
                >
                  {t('albumsTitle')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleAnchor('faqs')}
                  className="text-left hover:text-[#E6B85C]"
                >
                  {t('navFaqs')}
                </button>
              </li>
            </ul>
          </div>

          {/* Thamel Kathmandu Office + WhatsApp / LINE */}
          <div className="md:col-span-3">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              {t('footerContact')}
            </div>
            <div className="mt-4 space-y-1.5 text-[13px] text-slate-300">
              <div className="flex items-start gap-2 text-white">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E6B85C]" />
                <span>
                  {locale === 'ja'
                    ? fStr('addressJa', 'カトマンズ市タメル区26番地 クワバハル')
                    : fStr('addressEn', 'Kwabahal, Thamel Marg, Ward 26, Kathmandu')}
                </span>
              </div>
              <div className="pl-5 text-[13px] text-slate-400 tabular-nums">
                {fStr('coordinates', '27°42\'54"N 85°18\'44"E')} · {fStr('phone', '+977 985-1184920')}
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-md bg-[#16A34A] px-4 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-[#15803D]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{t('footerWhatsapp')}</span>
              </a>
              <a
                href={lineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-md border border-white/15 bg-white/[0.04] px-4 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-white/10"
              >
                <MessageCircle className="h-4 w-4 text-[#E6B85C]" />
                <span>{t('footerLine')}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Accreditation & Copyright Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-[13px] text-slate-400 sm:flex-row">
          <span>© 2027 Himalaya Keshiki Guide House (ヒマラヤ景色). All rights reserved.</span>
          <div className="flex items-center gap-2">
            {['NTB', 'TAAN', 'NMA', 'IPPG'].map((badge) => (
              <span
                key={badge}
                className="rounded-md border border-white/15 bg-white/[0.04] px-2.5 py-0.5 text-[13px] font-medium text-slate-200"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>
      </div>
      </div>
    </footer>
  );
};
