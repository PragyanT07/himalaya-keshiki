import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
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
      {/* Animated Japanese-Himalayan Alpine & Heritage Skyline */}
      <div className="pointer-events-none relative w-full overflow-hidden leading-none">
        <svg
          viewBox="0 0 1440 190"
          preserveAspectRatio="none"
          className="block h-32 w-full sm:h-44"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="footerSkyDome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#DCE4F0" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#BAC8DC" stopOpacity="0.12" />
            </linearGradient>
            <linearGradient id="footerRidgeBack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94A9C4" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#1A2942" stopOpacity="0.7" />
            </linearGradient>
            <linearGradient id="footerMistGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#E6B85C" stopOpacity="0" />
              <stop offset="50%" stopColor="#E6B85C" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#E6B85C" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Soft Alpine Sky Halo */}
          <ellipse cx="720" cy="195" rx="540" ry="160" fill="url(#footerSkyDome)" />

          {/* Breathing Hanko Sun Disc behind Torii & Peaks */}
          <motion.circle
            cx="952"
            cy="68"
            r="34"
            fill="#D9381E"
            animate={{ scale: [1, 1.12, 1], opacity: [0.14, 0.26, 0.14] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '952px 68px' }}
          />
          <motion.circle
            cx="952"
            cy="68"
            r="17"
            fill="#D9381E"
            animate={{ scale: [1, 1.05, 1], opacity: [0.32, 0.48, 0.32] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '952px 68px' }}
          />

          {/* Distant Himalayan Snow Massif */}
          <path
            d="M0 185 L95 124 L185 152 L305 88 L420 140 L540 74 L645 132 L720 96 L820 144 L930 82 L1045 138 L1170 86 L1295 142 L1385 112 L1440 144 L1440 190 L0 190 Z"
            fill="url(#footerRidgeBack)"
          />

          {/* Drifting Ukiyo-e Valley Mist Ribbon */}
          <motion.path
            d="M-80 144 Q180 132 420 144 T920 140 T1480 144"
            fill="none"
            stroke="url(#footerMistGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            animate={{ x: [0, 36, 0] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Floating Sakura Petals & Alpine Snowflakes */}
          {[
            { cx: 240, cy: 52, r: 2.2, color: '#F9A8D4', dur: 7 },
            { cx: 460, cy: 38, r: 1.8, color: '#E2E8F0', dur: 9 },
            { cx: 690, cy: 46, r: 2.3, color: '#FBCFE8', dur: 8 },
            { cx: 880, cy: 34, r: 1.9, color: '#FDE68A', dur: 10 },
            { cx: 1120, cy: 48, r: 2.2, color: '#F9A8D4', dur: 7.5 },
            { cx: 1310, cy: 40, r: 1.8, color: '#E2E8F0', dur: 8.5 },
          ].map((p, idx) => (
            <motion.circle
              key={idx}
              cx={p.cx}
              cy={p.cy}
              r={p.r}
              fill={p.color}
              animate={{
                y: [0, 38, 0],
                x: [0, idx % 2 === 0 ? 14 : -14, 0],
                opacity: [0.15, 0.75, 0.15],
              }}
              transition={{
                duration: p.dur,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: idx * 0.7,
              }}
            />
          ))}

          {/* Foreground Kathmandu Stupa, Pagoda, Japanese Torii & Valley Silhouette */}
          <path
            d="M0 190 L0 166 L70 166 L95 140 L120 166 L175 166 L175 148 L165 148 L185 130 L205 148 L195 148 L195 166 L255 166 L268 110 L276 110 L288 166 L340 166 L340 146 L330 146 L352 128 L374 146 L364 146 L364 166 L430 166 L430 150 L422 150 L442 136 L462 150 L454 150 L454 166 L545 166 Q575 136 625 136 L632 113 L636 104 L640 113 L647 136 Q697 136 727 166 L810 166 L810 134 L794 134 L816 120 L800 120 L822 106 L844 120 L828 120 L850 134 L834 134 L834 166 L920 166 L920 130 L912 130 L912 124 L978 124 L978 130 L970 130 L970 166 L958 166 L958 136 L932 136 L932 166 L1040 166 L1040 144 L1026 144 L1052 126 L1036 126 L1062 108 L1088 126 L1072 126 L1098 144 L1084 144 L1084 166 L1165 166 L1165 128 L1148 128 L1176 112 L1156 112 L1184 96 L1166 96 L1194 80 L1222 96 L1204 96 L1232 112 L1212 112 L1240 128 L1223 128 L1223 166 L1315 166 L1315 148 L1348 136 L1382 148 L1382 166 L1440 166 L1440 190 Z"
            fill="#0C1628"
          />

          {/* Swaying Tibetan Prayer Flag Lines from Stupa Spire */}
          <motion.path
            d="M636 106 Q565 132 485 162 M636 106 Q710 132 790 162"
            fill="none"
            stroke="#C69214"
            strokeWidth="1.2"
            strokeDasharray="4 3"
            animate={{ strokeOpacity: [0.35, 0.72, 0.35], y: [0, 1.5, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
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
