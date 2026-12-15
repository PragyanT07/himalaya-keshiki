import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, MessageCircle, Send } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import { fetchExpeditions, fetchSiteContent, subscribeNewsletter } from '../services/api';
import { COMPANY_PAGES } from '../data/companyPagesData';
import type { Expedition } from '../types/expedition';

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
    <footer className="relative border-t border-[#C69214]/25 bg-[#0C1628] text-white">
      {/* Animated Ukiyo-e Indigo × Himalayan Twilight Horizon */}
      <div className="pointer-events-none relative w-full overflow-hidden bg-gradient-to-b from-[#0E1729] via-[#13223D] to-[#0C1628] leading-none">
        <svg
          viewBox="0 0 1440 200"
          preserveAspectRatio="xMidYMax slice"
          className="block h-36 w-full sm:h-48"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="footerHankoGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#D9381E" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#C69214" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#0E1729" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="footerHimalayaFar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#334B72" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#0F1C33" stopOpacity="0.9" />
            </linearGradient>
            <linearGradient id="footerHimalayaMid" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E3356" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#0C1628" stopOpacity="1" />
            </linearGradient>
            <linearGradient id="footerMistGold" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#E6B85C" stopOpacity="0" />
              <stop offset="35%" stopColor="#E6B85C" stopOpacity="0.18" />
              <stop offset="65%" stopColor="#93C5FD" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#E6B85C" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Subtle Japanese Seigaiha / Topographic Sky Rings */}
          <g fill="none" stroke="#C69214" strokeOpacity="0.09" strokeWidth="1">
            <circle cx="1040" cy="84" r="78" />
            <circle cx="1040" cy="84" r="118" strokeDasharray="3 6" />
            <circle cx="1040" cy="84" r="162" />
            <circle cx="420" cy="140" r="110" strokeDasharray="2 7" />
          </g>

          {/* Breathing Vermilion Hanko Sun & Gold Halo */}
          <motion.circle
            cx="1040"
            cy="84"
            r="72"
            fill="url(#footerHankoGlow)"
            animate={{ scale: [1, 1.08, 1], opacity: [0.75, 1, 0.75] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '1040px 84px' }}
          />
          <motion.circle
            cx="1040"
            cy="84"
            r="26"
            fill="#D9381E"
            animate={{ scale: [1, 1.04, 1], opacity: [0.72, 0.9, 0.72] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '1040px 84px' }}
          />

          {/* Distant Himalayan Peaks (Left-Center) & Mount Fuji (Right) */}
          <path
            d="M0 198 L75 136 L148 160 L255 86 L340 132 L445 64 L545 128 L635 84 L735 138 L825 104 L915 144 Q985 130 1040 86 Q1095 130 1165 144 L1265 112 L1365 148 L1440 124 L1440 200 L0 200 Z"
            fill="url(#footerHimalayaFar)"
          />

          {/* Kimpaku Gold Snow-Ridge Accent Line */}
          <path
            d="M255 86 L340 132 L445 64 L545 128 L635 84 M965 132 Q1008 112 1040 86 Q1072 112 1115 132"
            fill="none"
            stroke="#E6B85C"
            strokeOpacity="0.32"
            strokeWidth="1.2"
          />

          {/* Midground Alpine Ridge */}
          <path
            d="M0 200 L0 162 L120 134 L240 166 L370 126 L500 164 L640 136 L780 166 L930 138 L1085 164 L1220 132 L1350 162 L1440 144 L1440 200 Z"
            fill="url(#footerHimalayaMid)"
          />

          {/* Drifting Golden Valley Mist Ribbons */}
          <motion.path
            d="M-120 156 Q160 142 440 156 T980 152 T1540 156"
            fill="none"
            stroke="url(#footerMistGold)"
            strokeWidth="14"
            strokeLinecap="round"
            animate={{ x: [0, 44, 0] }}
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.path
            d="M-80 170 Q240 160 560 172 T1160 166 T1560 170"
            fill="none"
            stroke="url(#footerMistGold)"
            strokeWidth="8"
            strokeLinecap="round"
            animate={{ x: [28, -28, 28] }}
            transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Drifting Sakura Petals & Himalayan Starlight */}
          {[
            { cx: 180, cy: 56, r: 2, color: '#F9A8D4', dur: 8 },
            { cx: 360, cy: 40, r: 1.6, color: '#E6B85C', dur: 10 },
            { cx: 560, cy: 52, r: 2.1, color: '#FBCFE8', dur: 9 },
            { cx: 760, cy: 36, r: 1.7, color: '#E2E8F0', dur: 11 },
            { cx: 920, cy: 48, r: 2, color: '#F9A8D4', dur: 8.5 },
            { cx: 1210, cy: 42, r: 1.8, color: '#E6B85C', dur: 9.5 },
            { cx: 1340, cy: 60, r: 2, color: '#FBCFE8', dur: 7.5 },
          ].map((p, idx) => (
            <motion.circle
              key={idx}
              cx={p.cx}
              cy={p.cy}
              r={p.r}
              fill={p.color}
              animate={{
                y: [0, 26, 0],
                x: [0, idx % 2 === 0 ? 12 : -12, 0],
                opacity: [0.18, 0.85, 0.18],
              }}
              transition={{
                duration: p.dur,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: idx * 0.6,
              }}
            />
          ))}

          {/* Foreground Ground + Nepali Stupa (Left-Center) + Curved Japanese Torii & Pagoda (Right) */}
          <path
            d="M0 200 L0 180 L170 180 L185 162 L200 180 L330 180 Q365 144 415 144 L424 118 L430 104 L436 118 L445 144 Q495 144 530 180 L760 180 L760 156 L746 156 L768 142 L754 142 L774 128 L794 142 L780 142 L802 156 L788 156 L788 180 L1185 180 L1185 146 L1168 146 L1194 128 L1174 128 L1200 110 L1182 110 L1208 92 L1234 110 L1216 110 L1242 128 L1222 128 L1248 146 L1231 146 L1231 180 L1440 180 L1440 200 Z"
            fill="#0C1628"
          />

          {/* Curved Japanese Torii Gate Silhouette */}
          <g fill="#0C1628">
            <path d="M982 132 Q1040 140 1098 132 L1095 124 Q1040 132 985 124 Z" />
            <rect x="994" y="142" width="92" height="5" rx="1" />
            <rect x="1008" y="132" width="8" height="50" />
            <rect x="1064" y="132" width="8" height="50" />
          </g>

          {/* Golden Stupa Finial & Swaying Prayer Flag Lines */}
          <circle cx="430" cy="102" r="2.6" fill="#E6B85C" />
          <motion.path
            d="M430 106 Q345 138 250 176 M430 106 Q518 138 612 176"
            fill="none"
            stroke="#E6B85C"
            strokeWidth="1.2"
            strokeDasharray="5 4"
            animate={{ strokeOpacity: [0.35, 0.78, 0.35], y: [0, 1.8, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.path
            d="M430 112 Q360 142 290 176 M430 112 Q500 142 570 176"
            fill="none"
            stroke="#D9381E"
            strokeWidth="1"
            strokeDasharray="4 6"
            animate={{ strokeOpacity: [0.25, 0.65, 0.25], y: [0, -1.2, 0] }}
            transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
          />
        </svg>
      </div>

      {/* Main Deep Alpine Indigo Footer Canvas */}
      <div className="bg-gradient-to-b from-[#0C1628] via-[#091120] to-[#070D18] pt-8 pb-14">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          {/* Top Location Tag & Newsletter Strip */}
          <div className="mb-12 flex flex-col justify-between gap-6 border-b border-white/10 pb-10 lg:flex-row lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#E6B85C]">
                <motion.span
                  animate={{ rotate: 360 }}
                  transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#E6B85C]/60 text-[10px]"
                >
                  ☸
                </motion.span>
                <span>
                  {locale === 'ja'
                    ? 'カトマンズ · ネパール ⇄ 日本の山岳美'
                    : 'KATHMANDU · NEPAL × JAPANESE ALPINISM'}
                </span>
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
            <ul className="mt-4 space-y-2 text-left text-[13px] text-slate-300">
              {COMPANY_PAGES.slice(0, 6).map((item) => (
                <li key={item.slug}>
                  <Link to={`/company/${item.slug}`} className="text-left hover:text-[#E6B85C]">
                    {lt(item.navTitle)}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/blog" className="text-left hover:text-[#E6B85C]">
                  {t('navJournal')}
                </Link>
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
