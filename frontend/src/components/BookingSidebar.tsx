import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarCheck, Check, ChevronDown, MessageCircle, ShieldCheck } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import type { Expedition, ExpeditionAddonId, PricingTier } from '../types/expedition';

interface BookingSidebarProps {
  expedition: Expedition;
  groupTier: PricingTier['groupSize'];
  setGroupTier: (tier: PricingTier['groupSize']) => void;
  selectedDepartureId: string;
  setSelectedDepartureId: (id: string) => void;
  selectedAddOns: ExpeditionAddonId[];
  onToggleAddOn: (id: ExpeditionAddonId) => void;
  onOpenReserveModal: () => void;
}

const DISCOUNT_META: Record<
  PricingTier['groupSize'],
  {
    title: { ja: string; en: string };
    badge: { ja: string; en: string } | null;
    discountPct: number;
    popular?: boolean;
    paxCount: number;
  }
> = {
  '1': {
    title: { ja: '1名 (ソロ)', en: '1 Trekker (Solo)' },
    badge: null,
    discountPct: 0,
    paxCount: 1,
  },
  '2': {
    title: { ja: '2–3名', en: '2–3 Trekkers' },
    badge: { ja: '8% OFF', en: 'Save 8%' },
    discountPct: 8,
    paxCount: 2,
  },
  '4': {
    title: { ja: '4–7名', en: '4–7 Trekkers' },
    badge: { ja: '15% OFF · 人気', en: 'Save 15% · Popular' },
    discountPct: 15,
    popular: true,
    paxCount: 4,
  },
  '8+': {
    title: { ja: '8名以上', en: '8+ Group' },
    badge: { ja: '22% OFF', en: 'Save 22%' },
    discountPct: 22,
    paxCount: 8,
  },
};

export const BookingSidebar: React.FC<BookingSidebarProps> = ({
  expedition,
  groupTier,
  setGroupTier,
  selectedDepartureId,
  setSelectedDepartureId,
  selectedAddOns,
  onToggleAddOn,
  onOpenReserveModal,
}) => {
  const { locale, currency, lt, formatPrice } = useLocale();
  const [departureOpen, setDepartureOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDepartureOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setDepartureOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  const tierMeta = DISCOUNT_META[groupTier];
  const baseSolo =
    expedition.pricingTiers.find((t) => t.groupSize === '1') ?? expedition.pricingTiers[0];
  const activeTier =
    expedition.pricingTiers.find((t) => t.groupSize === groupTier) ?? expedition.pricingTiers[0];

  // Apply exact group discount against solo rate or tier price
  const discountedPerPersonUsd =
    tierMeta.discountPct > 0
      ? Math.round(baseSolo.priceUsd * (1 - tierMeta.discountPct / 100))
      : activeTier.priceUsd;
  const discountedPerPersonJpy =
    tierMeta.discountPct > 0
      ? Math.round((baseSolo.priceJpy * (1 - tierMeta.discountPct / 100)) / 1000) * 1000
      : activeTier.priceJpy;

  const addOnsCatalog: {
    id: ExpeditionAddonId;
    label: { ja: string; en: string };
    priceUsd: number;
    priceJpy: number;
  }[] = [
    {
      id: 'japanese_guide',
      label: {
        ja: '専属・日本語堪能シェルパガイド',
        en: 'Dedicated Japanese-Speaking Lead Guide',
      },
      priceUsd: 140,
      priceJpy: 21000,
    },
    {
      id: 'heritage_hotel',
      label: {
        ja: 'カトマンズ前後泊 ヘリテージホテル (2泊)',
        en: 'Pre/Post Kathmandu Heritage Hotel (2 Nights)',
      },
      priceUsd: 120,
      priceJpy: 18000,
    },
    {
      id: 'heli_return',
      label: {
        ja: 'ゴラクシェプ / ルクラ発 ヘリコプター帰還',
        en: 'Helicopter Return From Gorak Shep / Lukla',
      },
      priceUsd: 450,
      priceJpy: 68000,
    },
  ];

  const addOnTotalUsd = addOnsCatalog
    .filter((a) => selectedAddOns.includes(a.id))
    .reduce((sum, a) => sum + a.priceUsd, 0);
  const addOnTotalJpy = addOnsCatalog
    .filter((a) => selectedAddOns.includes(a.id))
    .reduce((sum, a) => sum + a.priceJpy, 0);

  const perPersonUsd = discountedPerPersonUsd + addOnTotalUsd;
  const perPersonJpy = discountedPerPersonJpy + addOnTotalJpy;
  const groupTotalUsd = perPersonUsd * tierMeta.paxCount;
  const groupTotalJpy = perPersonJpy * tierMeta.paxCount;

  const selectedDeparture =
    expedition.departures2027.find((d) => d.id === selectedDepartureId) ??
    expedition.departures2027[0];

  const addOnNames = addOnsCatalog
    .filter((a) => selectedAddOns.includes(a.id))
    .map((a) => lt(a.label))
    .join(', ');

  const prefilledMessage =
    locale === 'ja'
      ? `【ヒマラヤ景色 2027年遠征見積】\nコース: ${expedition.title.ja}\n希望出発日: ${selectedDeparture?.startDate ?? '相談'}\n人数帯: ${lt(tierMeta.title)} (${tierMeta.discountPct > 0 ? `${tierMeta.discountPct}%割引` : '標準'})\nオプション: ${addOnNames || 'なし'}\n概算(${currency}): ${formatPrice(perPersonUsd, perPersonJpy)} /名`
      : `[Himalaya Keshiki 2027 Dispatch]\nExpedition: ${expedition.title.en}\nDeparture: ${selectedDeparture?.startDate ?? 'Flexible'}\nGroup Tier: ${lt(tierMeta.title)}${tierMeta.discountPct > 0 ? ` (Save ${tierMeta.discountPct}%)` : ''}\nAdd-ons: ${addOnNames || 'None'}\nEstimate (${currency}): ${formatPrice(perPersonUsd, perPersonJpy)} /person`;

  const whatsappLink = `https://wa.me/9779749491544?text=${encodeURIComponent(prefilledMessage)}`;
  const lineLink = 'https://line.me/ti/p/MP3wDzZ8d8';

  return (
    <div className="rounded-lg border border-slate-200/90 bg-white shadow-[0_20px_50px_rgba(15,27,46,0.08)] lg:sticky lg:top-28 lg:flex lg:max-h-[calc(100vh-8rem)] lg:flex-col lg:overflow-hidden">
      {/* Warm Urushi & Slate Top Price Banner */}
      <div className="shrink-0 rounded-t-lg bg-[#11192E] p-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-slate-300">
            {locale === 'ja' ? '1名様あたり概算' : 'Per Person Rate'}
          </span>
          {tierMeta.discountPct > 0 && (
            <span className="rounded-md bg-[#D9381E] px-2.5 py-0.5 text-[13px] font-semibold text-white">
              SAVE {tierMeta.discountPct}% · GROUP TIER
            </span>
          )}
        </div>

        <div className="mt-2 flex items-baseline gap-3">
          <span className="font-sans text-3xl font-bold tracking-tight text-white tabular-nums">
            {formatPrice(perPersonUsd, perPersonJpy)}
          </span>
          {tierMeta.discountPct > 0 && (
            <span className="text-sm text-slate-400 line-through tabular-nums">
              {formatPrice(baseSolo.priceUsd + addOnTotalUsd, baseSolo.priceJpy + addOnTotalJpy)}
            </span>
          )}
        </div>

        <div className="mt-2 text-[13px] font-medium text-[#E6B85C] tabular-nums">
          {locale === 'ja'
            ? `${tierMeta.paxCount}名様合計: ${formatPrice(groupTotalUsd, groupTotalJpy)}`
            : `Total for ${tierMeta.paxCount} ${tierMeta.paxCount === 1 ? 'Trekker' : 'Trekkers'}: ${formatPrice(groupTotalUsd, groupTotalJpy)}`}
        </div>
      </div>

      <div className="keshiki-scrollbar space-y-5 p-5 lg:flex-1 lg:overflow-y-auto">
        {/* 2x2 Interactive Group Size & Discount Selector */}
        <div>
          <div className="text-[13px] font-semibold text-[#0F1B2E]">
            {locale === 'ja' ? 'グループ人数 & 団体割引' : 'Group Size & Savings'}
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            {(['1', '2', '4', '8+'] as PricingTier['groupSize'][]).map((sizeKey) => {
              const meta = DISCOUNT_META[sizeKey];
              const isSelected = groupTier === sizeKey;
              return (
                <button
                  key={sizeKey}
                  type="button"
                  onClick={() => setGroupTier(sizeKey)}
                  className={`relative rounded-md border p-3 text-left transition-all ${
                    isSelected
                      ? 'border-[#D9381E] bg-[#FDF2F0]/65 ring-1 ring-[#D9381E]'
                      : 'border-slate-200 bg-[#F8FAFC] hover:border-slate-300'
                  }`}
                >
                  <div className="text-[13px] font-semibold text-[#0F1B2E]">
                    {lt(meta.title)}
                  </div>
                  <div
                    className={`mt-1 text-[13px] font-medium ${
                      meta.discountPct > 0 ? 'text-[#D9381E]' : 'text-slate-500'
                    }`}
                  >
                    {meta.badge
                      ? lt(meta.badge)
                      : locale === 'ja'
                        ? '標準料金'
                        : 'Standard Rate'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Departure Window Popover */}
        <div ref={popoverRef} className="relative">
          <div className="text-[13px] font-semibold text-[#0F1B2E]">
            {locale === 'ja' ? '2027年 出発日' : '2027 Departure Window'}
          </div>
          <button
            type="button"
            onClick={() => setDepartureOpen((o) => !o)}
            aria-expanded={departureOpen}
            className="mt-2 flex w-full items-center justify-between rounded-md border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-left text-sm font-medium text-[#0F1B2E] transition-colors hover:border-slate-300"
          >
            <span className="truncate tabular-nums">
              {selectedDeparture?.startDate} ·{' '}
              {selectedDeparture ? lt(selectedDeparture.seasonKigo) : ''}
            </span>
            <ChevronDown
              className={`ml-2 h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                departureOpen ? 'rotate-180 text-[#D9381E]' : ''
              }`}
            />
          </button>

          <AnimatePresence>
            {departureOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="absolute left-0 right-0 top-full z-40 mt-1.5 rounded-lg border border-slate-200 bg-white p-1.5 shadow-xl"
              >
                {expedition.departures2027.map((dep) => {
                  const selected = dep.id === selectedDepartureId;
                  return (
                    <button
                      key={dep.id}
                      type="button"
                      onClick={() => {
                        setSelectedDepartureId(dep.id);
                        setDepartureOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-[13px] transition-colors ${
                        selected
                          ? 'bg-slate-100 font-semibold text-[#0F1B2E]'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <div className="tabular-nums">{dep.startDate}</div>
                        <div className="text-[13px] text-slate-500">
                          {lt(dep.seasonKigo)} · {dep.spotsLeft}{' '}
                          {locale === 'ja' ? '席' : 'spots'}
                        </div>
                      </div>
                      {selected && <Check className="h-4 w-4 text-[#D9381E]" />}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Essential Expedition Add-Ons */}
        <div>
          <div className="text-[13px] font-semibold text-[#0F1B2E]">
            {locale === 'ja' ? 'オプション手配' : 'Essential Expedition Add-Ons'}
          </div>
          <div className="mt-2.5 space-y-2">
            {addOnsCatalog.map((addon) => {
              const checked = selectedAddOns.includes(addon.id);
              return (
                <label
                  key={addon.id}
                  className={`flex cursor-pointer items-start justify-between gap-3 rounded-md border p-3 transition-colors ${
                    checked
                      ? 'border-[#D9381E]/50 bg-[#FDF2F0]/45'
                      : 'border-slate-200 bg-[#F8FAFC] hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleAddOn(addon.id)}
                      className="mt-0.5 h-4 w-4 accent-[#D9381E]"
                    />
                    <span className="text-[13px] font-medium text-[#0F1B2E]">
                      {lt(addon.label)}
                    </span>
                  </div>
                  <span className="shrink-0 text-[13px] font-semibold text-[#9A6B16] tabular-nums">
                    +{formatPrice(addon.priceUsd, addon.priceJpy)}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Trust & Policy Summary */}
        <div className="flex items-start gap-2 rounded-md border border-slate-200/80 bg-[#F8FAFC] p-3 text-[13px] text-slate-600">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#D9381E]" />
          <span>
            {locale === 'ja'
              ? '15%の申込金でルクラ便を確約 · 日程変更は生涯無料 · 24時間タメル窓口'
              : '15% Deposit to Lock Lukla Flights · Free Lifetime Date Change · 24/7 Thamel Desk'}
          </span>
        </div>
      </div>

      {/* Pinned Action Stack */}
      <div className="shrink-0 space-y-2 border-t border-slate-100 bg-white p-5">
        <button
          type="button"
          onClick={onOpenReserveModal}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-[#D9381E] px-4 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(217,56,30,0.28)] transition-colors hover:bg-[#B91C1C]"
        >
          <CalendarCheck className="h-4 w-4" />
          <span>
            {locale === 'ja' ? '遠征席を仮予約する' : 'Reserve Expedition Spot'}
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-1.5 rounded-md bg-[#16A34A] px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#15803D]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>{locale === 'ja' ? 'WhatsApp' : 'WhatsApp'}</span>
          </a>

          <a
            href={lineLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0F1B2E] transition-colors hover:bg-slate-100"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#0E1729]" />
            <span>{locale === 'ja' ? 'LINE相談' : 'LINE'}</span>
          </a>
        </div>
      </div>
    </div>
  );
};
