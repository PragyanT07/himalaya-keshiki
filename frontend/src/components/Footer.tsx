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
    <footer className="border-t border-white/10 bg-[#0B111E] py-16 text-white">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand + Newsletter Dispatch */}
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

            {/* Newsletter Dispatch */}
            <div className="mt-6">
              <div className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                {locale === 'ja' ? '2027年 山岳通信' : '2027 Dispatch Notes'}
              </div>
              {subscribed ? (
                <div className="mt-2 rounded-md border border-white/15 bg-white/[0.05] px-3 py-2 text-xs text-[#E6B85C]">
                  {locale === 'ja'
                    ? 'ご登録ありがとうございます。'
                    : 'Subscribed to seasonal trail & permit updates.'}
                </div>
              ) : (
                <form onSubmit={handleNewsletter} className="mt-2 flex gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={locale === 'ja' ? 'メールアドレス' : 'you@example.com'}
                    aria-label="Newsletter email"
                    className="w-full rounded-md border border-white/15 bg-white/[0.05] px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-[#E6B85C] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Subscribe"
                    className="inline-flex shrink-0 items-center justify-center rounded-md bg-[#D9381E] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#B91C1C]"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
            </div>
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
                <button
                  type="button"
                  onClick={() => handleAnchor('travel-journal')}
                  className="text-left hover:text-[#E6B85C]"
                >
                  {t('navJournal')}
                </button>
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
                className="flex w-full items-center justify-center gap-2 rounded-md bg-[#D9381E] px-4 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-[#B91C1C]"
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
    </footer>
  );
};
