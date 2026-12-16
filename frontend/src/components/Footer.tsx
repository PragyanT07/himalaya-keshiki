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

  const waDigits = fStr('whatsappNumber', '9779749491544').replace(/[^\d]/g, '') || '9779749491544';
  const whatsappUrl =
    `https://wa.me/${waDigits}?text=` +
    encodeURIComponent(
      'Hello Himalaya Keshiki (ヒマラヤ景色), I would like to inquire about a 2027 Himalayan expedition.',
    );
  const customLineUrl = fStr('lineUrl', '');
  const lineHandle = fStr('lineHandle', '').replace(/^@/, '');
  const lineUrl = customLineUrl
    ? customLineUrl
    : lineHandle && lineHandle !== 'himalayakeshiki'
      ? `https://line.me/R/ti/p/@${lineHandle}`
      : 'https://line.me/ti/p/MP3wDzZ8d8';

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
    <footer className="relative border-t border-slate-200/80 bg-[#F4F6FA] text-[#0F1B2E]">
      {/* Animated Japanese × Nepali Dawn Horizon (Light Washi & Alpine Mist) */}
      <div className="pointer-events-none relative w-full overflow-hidden bg-gradient-to-b from-[#F8FAFC] via-[#EEF2F7] to-[#F4F6FA] leading-none">
        <svg
          viewBox="0 0 1440 200"
          preserveAspectRatio="xMidYMax slice"
          className="block h-36 w-full sm:h-48"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="footerDawnSun" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#D9381E" stopOpacity="0.24" />
              <stop offset="55%" stopColor="#C69214" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#F8FAFC" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="footerPeakFarLight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#CBD5E1" stopOpacity="0.16" />
            </linearGradient>
            <linearGradient id="footerPeakMidLight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#475569" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.18" />
            </linearGradient>
            <linearGradient id="footerMistLight" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.85" />
              <stop offset="65%" stopColor="#FEF3C7" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Subtle Seigaiha / Topographic Sun Rings */}
          <g fill="none" stroke="#C69214" strokeOpacity="0.16" strokeWidth="1">
            <circle cx="1040" cy="82" r="76" />
            <circle cx="1040" cy="82" r="116" strokeDasharray="3 6" />
            <circle cx="1040" cy="82" r="158" />
            <circle cx="420" cy="145" r="105" strokeDasharray="2 7" />
          </g>

          {/* Breathing Vermilion Hanko Sun */}
          <motion.circle
            cx="1040"
            cy="82"
            r="68"
            fill="url(#footerDawnSun)"
            animate={{ scale: [1, 1.09, 1], opacity: [0.8, 1, 0.8] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '1040px 82px' }}
          />
          <motion.circle
            cx="1040"
            cy="82"
            r="24"
            fill="#D9381E"
            animate={{ scale: [1, 1.05, 1], opacity: [0.78, 0.92, 0.78] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '1040px 82px' }}
          />

          {/* Distant Himalayan Snow Peaks (Left-Center) & Mount Fuji (Right) */}
          <path
            d="M0 198 L75 136 L148 160 L255 86 L340 132 L445 64 L545 128 L635 84 L735 138 L825 104 L915 144 Q985 130 1040 86 Q1095 130 1165 144 L1265 112 L1365 148 L1440 124 L1440 200 L0 200 Z"
            fill="url(#footerPeakFarLight)"
          />

          {/* Delicate Kimpaku Gold Snow-Crest Lines */}
          <path
            d="M255 86 L340 132 L445 64 L545 128 L635 84 M965 132 Q1008 112 1040 86 Q1072 112 1115 132"
            fill="none"
            stroke="#C69214"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />

          {/* Midground Sumi-e Ridge */}
          <path
            d="M0 200 L0 162 L120 134 L240 166 L370 126 L500 164 L640 136 L780 166 L930 138 L1085 164 L1220 132 L1350 162 L1440 144 L1440 200 Z"
            fill="url(#footerPeakMidLight)"
          />

          {/* Drifting Morning Mist Ribbons */}
          <motion.path
            d="M-120 154 Q160 140 440 154 T980 150 T1540 154"
            fill="none"
            stroke="url(#footerMistLight)"
            strokeWidth="16"
            strokeLinecap="round"
            animate={{ x: [0, 48, 0] }}
            transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.path
            d="M-80 172 Q240 162 560 174 T1160 168 T1560 172"
            fill="none"
            stroke="url(#footerMistLight)"
            strokeWidth="10"
            strokeLinecap="round"
            animate={{ x: [30, -30, 30] }}
            transition={{ duration: 19, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Floating Sakura Petals & Gold Dawn Motes */}
          {[
            { cx: 180, cy: 56, r: 2.3, color: '#F472B6', dur: 8 },
            { cx: 360, cy: 40, r: 1.8, color: '#C69214', dur: 10 },
            { cx: 560, cy: 52, r: 2.2, color: '#FB7185', dur: 9 },
            { cx: 760, cy: 36, r: 1.8, color: '#64748B', dur: 11 },
            { cx: 920, cy: 48, r: 2.2, color: '#F472B6', dur: 8.5 },
            { cx: 1210, cy: 42, r: 1.9, color: '#C69214', dur: 9.5 },
            { cx: 1340, cy: 60, r: 2.2, color: '#FB7185', dur: 7.5 },
          ].map((p, idx) => (
            <motion.circle
              key={idx}
              cx={p.cx}
              cy={p.cy}
              r={p.r}
              fill={p.color}
              animate={{
                y: [0, 28, 0],
                x: [0, idx % 2 === 0 ? 14 : -14, 0],
                opacity: [0.25, 0.85, 0.25],
              }}
              transition={{
                duration: p.dur,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: idx * 0.6,
              }}
            />
          ))}

          {/* Foreground Ground + Nepali Stupa (Left-Center) + Pagoda & Torii (Right) */}
          <path
            d="M0 200 L0 182 L170 182 L185 164 L200 182 L330 182 Q365 146 415 146 L424 120 L430 106 L436 120 L445 146 Q495 146 530 182 L760 182 L760 158 L746 158 L768 144 L754 144 L774 130 L794 144 L780 144 L802 158 L788 158 L788 182 L1185 182 L1185 148 L1168 148 L1194 130 L1174 130 L1200 112 L1182 112 L1208 94 L1234 112 L1216 112 L1242 130 L1222 130 L1248 148 L1231 148 L1231 182 L1440 182 L1440 200 Z"
            fill="#0F1B2E"
            fillOpacity="0.88"
          />

          {/* Curved Japanese Torii Gate Silhouette (Vermilion Accent) */}
          <g fill="#D9381E" fillOpacity="0.88">
            <path d="M982 134 Q1040 142 1098 134 L1095 126 Q1040 134 985 126 Z" />
            <rect x="994" y="144" width="92" height="5" rx="1" />
            <rect x="1008" y="134" width="8" height="50" />
            <rect x="1064" y="134" width="8" height="50" />
          </g>

          {/* Golden Stupa Finial & Swaying Prayer Flag Lines */}
          <circle cx="430" cy="104" r="2.8" fill="#C69214" />
          <motion.path
            d="M430 108 Q345 140 250 178 M430 108 Q518 140 612 178"
            fill="none"
            stroke="#C69214"
            strokeWidth="1.3"
            strokeDasharray="5 4"
            animate={{ strokeOpacity: [0.45, 0.9, 0.45], y: [0, 1.8, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.path
            d="M430 114 Q360 144 290 178 M430 114 Q500 144 570 178"
            fill="none"
            stroke="#D9381E"
            strokeWidth="1.1"
            strokeDasharray="4 6"
            animate={{ strokeOpacity: [0.35, 0.75, 0.35], y: [0, -1.2, 0] }}
            transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Subtle Light Footer Ground Blend */}
          <rect x="0" y="192" width="1440" height="8" fill="#F4F6FA" />
        </svg>
      </div>

      {/* Main Light Washi & Alpine Mist Footer Canvas */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="bg-[#F4F6FA] pt-8 pb-14"
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          {/* Top Location Tag & Newsletter Card */}
          <div className="mb-12 flex flex-col justify-between gap-6 rounded-xl border border-slate-200/90 bg-white p-6 shadow-[0_6px_24px_rgba(15,27,46,0.04)] sm:p-8 lg:flex-row lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#9A6B16]">
                <motion.span
                  animate={{ rotate: 360 }}
                  transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#C69214]/60 text-[10px] text-[#9A6B16]"
                >
                  ☸
                </motion.span>
                <span>
                  {locale === 'ja'
                    ? 'カトマンズ · ネパール ⇄ 日本の山岳美'
                    : 'KATHMANDU · NEPAL × JAPANESE ALPINISM'}
                </span>
              </div>
              <p className="mt-1.5 font-serif text-2xl font-medium text-[#0F1B2E]">
                {locale === 'ja'
                  ? '季節の出発日程とトレイル速報をお届け'
                  : 'Seasonal departures & Himalayan trail notes'}
              </p>
            </div>

            {subscribed ? (
              <div className="rounded-md border border-[#C69214]/40 bg-[#FDF8EC] px-4 py-2.5 text-sm font-medium text-[#9A6B16]">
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
                  className="w-full rounded-md border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#0F1B2E] placeholder:text-slate-400 focus:border-[#D9381E] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Subscribe"
                  className="inline-flex shrink-0 items-center gap-2 rounded-md bg-[#D9381E] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-all hover:-translate-y-0.5 hover:bg-[#B91C1C]"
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
              <Link to="/" className="group flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#D9381E] font-mincho text-lg font-semibold text-white shadow-sm transition-transform duration-300 group-hover:scale-105">
                  山
                </div>
                <div className="leading-none">
                  <div className="font-serif text-xl font-medium tracking-[0.06em] text-[#0F1B2E]">
                    Himalaya Keshiki
                  </div>
                  <div className="mt-1 font-mincho text-[13px] tracking-[0.22em] text-[#9A6B16]">
                    ヒマラヤ景色
                  </div>
                </div>
              </Link>

              <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-slate-600">
                {t('footerTagline')}
              </p>
            </div>

            {/* Everest Region Links */}
            <div className="md:col-span-3">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
                {locale === 'ja' ? 'エベレスト山域・主要ルート' : 'Everest & Flagship Routes'}
              </div>
              <ul className="mt-4 space-y-2">
                {flagshipRoutes.length === 0 ? (
                  <li className="border-b border-slate-200/80 py-2 text-[13px] text-slate-500">
                    {locale === 'ja'
                      ? '2027年 主要ルート準備中'
                      : '2027 Flagship Dossiers — Preparing'}
                  </li>
                ) : (
                  flagshipRoutes.map((exp) => (
                    <li key={exp.id}>
                      <Link
                        to={`/trek/${exp.slug}`}
                        className="flex items-center justify-between border-b border-slate-200/80 py-2 text-[13px] font-medium text-slate-700 transition-all hover:translate-x-0.5 hover:text-[#D9381E]"
                      >
                        <span className="pr-2">{lt(exp.title)}</span>
                        <span className="shrink-0 text-[13px] text-slate-500 tabular-nums">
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
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
                {t('navCompany')}
              </div>
              <ul className="mt-4 space-y-2 text-left text-[13px] font-medium text-slate-700">
                {COMPANY_PAGES.slice(0, 6).map((item) => (
                  <li key={item.slug}>
                    <Link
                      to={`/company/${item.slug}`}
                      className="inline-block text-left transition-all hover:translate-x-0.5 hover:text-[#D9381E]"
                    >
                      {lt(item.navTitle)}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    to="/blog"
                    className="inline-block text-left transition-all hover:translate-x-0.5 hover:text-[#D9381E]"
                  >
                    {t('navJournal')}
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleAnchor('faqs')}
                    className="inline-block text-left transition-all hover:translate-x-0.5 hover:text-[#D9381E]"
                  >
                    {t('navFaqs')}
                  </button>
                </li>
              </ul>
            </div>

            {/* Thamel Kathmandu Office + WhatsApp / LINE */}
            <div className="md:col-span-3">
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D9381E]">
                {t('footerContact')}
              </div>
              <div className="mt-4 space-y-1.5 text-[13px] text-slate-600">
                <div className="flex items-start gap-2 font-medium text-[#0F1B2E]">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D9381E]" />
                  <span>
                    {locale === 'ja'
                      ? fStr('addressJa', 'カトマンズ市タメル区26番地 クワバハル')
                      : fStr('addressEn', 'Kwabahal, Thamel Marg, Ward 26, Kathmandu')}
                  </span>
                </div>
                <div className="pl-5 text-[13px] text-slate-500 tabular-nums">
                  {fStr('coordinates', '27°42\'54"N 85°18\'44"E')} · {fStr('phone', '+977 974-9491544')}
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-[#16A34A] px-4 py-2.5 text-[13px] font-medium text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#15803D]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>{t('footerWhatsapp')}</span>
                </a>
                <a
                  href={lineUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-[13px] font-medium text-[#0F1B2E] shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#C69214] hover:bg-[#FDF8EC]"
                >
                  <MessageCircle className="h-4 w-4 text-[#9A6B16]" />
                  <span>{t('footerLine')}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Bottom Accreditation & Copyright Bar */}
          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-200/90 pt-6 text-[13px] text-slate-500 sm:flex-row">
            <span>© 2027 Himalaya Keshiki Guide House (ヒマラヤ景色). All rights reserved.</span>
            <div className="flex items-center gap-2">
              {['NTB', 'TAAN', 'NMA', 'IPPG'].map((badge) => (
                <span
                  key={badge}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-[13px] font-semibold text-[#0F1B2E]"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </footer>
  );
};
