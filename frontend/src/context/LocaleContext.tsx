import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Currency, Locale, LocalizedText } from '../types/expedition';
import { TRANSLATIONS } from '../i18n/translations';
import { API_BASE_URL } from '../services/api';
import {
  getLiveUsdToJpyRate,
  resolveAccurateJpy,
  resolveAccurateUsd,
  setLiveUsdToJpyRate,
} from '../utils/pricing';

interface LocaleContextValue {
  locale: Locale;
  currency: Currency;
  exchangeRate: number;
  isJapanDetected: boolean;
  setLocale: (locale: Locale) => void;
  setCurrency: (currency: Currency) => void;
  toggleLocale: () => void;
  toggleCurrency: () => void;
  t: (key: string) => string;
  lt: (text: LocalizedText) => string;
  formatPrice: (usd: number, jpy: number) => string;
}

const LocaleContext = createContext<LocaleContextValue | undefined>(undefined);

const STORAGE_LOCALE_KEY = 'hk_locale_v2';
const STORAGE_CURRENCY_KEY = 'hk_currency_v2';
const STORAGE_LOCALE_MANUAL_KEY = 'hk_locale_manual_v2';
const STORAGE_CURRENCY_MANUAL_KEY = 'hk_currency_manual_v2';

function detectJapanLocation(): boolean {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz === 'Asia/Tokyo' || tz === 'Japan') return true;
  } catch {
    // ignore timezone detection errors
  }
  try {
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
    if (langs.some((l) => typeof l === 'string' && l.toLowerCase().startsWith('ja'))) {
      return true;
    }
  } catch {
    // ignore navigator language errors
  }
  return false;
}

export const LocaleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isJapanDetected] = useState<boolean>(() => detectJapanLocation());
  const [exchangeRate, setExchangeRate] = useState<number>(() => getLiveUsdToJpyRate());

  useEffect(() => {
    let active = true;
    const url = API_BASE_URL
      ? `${API_BASE_URL}/api/exchange-rate`
      : 'https://open.er-api.com/v6/latest/USD';
    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { rate?: number; rates?: { JPY?: number } } | null) => {
        if (!active || !data) return;
        const rate = Number(data.rate ?? data.rates?.JPY);
        if (Number.isFinite(rate) && rate > 50 && rate < 500) {
          setLiveUsdToJpyRate(rate);
          setExchangeRate(rate);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const [locale, setLocaleState] = useState<Locale>(() => {
    const hasManual = localStorage.getItem(STORAGE_LOCALE_MANUAL_KEY) === '1';
    const saved = localStorage.getItem(STORAGE_LOCALE_KEY);
    if (hasManual && (saved === 'ja' || saved === 'en')) return saved;
    return detectJapanLocation() ? 'ja' : 'en';
  });

  const [currency, setCurrencyState] = useState<Currency>(() => {
    const hasManual = localStorage.getItem(STORAGE_CURRENCY_MANUAL_KEY) === '1';
    const saved = localStorage.getItem(STORAGE_CURRENCY_KEY);
    if (hasManual && (saved === 'JPY' || saved === 'USD')) return saved;
    return detectJapanLocation() ? 'JPY' : 'USD';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_LOCALE_KEY, locale);
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    localStorage.setItem(STORAGE_CURRENCY_KEY, currency);
  }, [currency]);

  const setLocale = (next: Locale) => {
    localStorage.setItem(STORAGE_LOCALE_MANUAL_KEY, '1');
    setLocaleState(next);
  };
  const setCurrency = (next: Currency) => {
    localStorage.setItem(STORAGE_CURRENCY_MANUAL_KEY, '1');
    setCurrencyState(next);
  };
  const toggleLocale = () => {
    localStorage.setItem(STORAGE_LOCALE_MANUAL_KEY, '1');
    setLocaleState((prev) => (prev === 'ja' ? 'en' : 'ja'));
  };
  const toggleCurrency = () => {
    localStorage.setItem(STORAGE_CURRENCY_MANUAL_KEY, '1');
    setCurrencyState((prev) => (prev === 'JPY' ? 'USD' : 'JPY'));
  };

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      currency,
      exchangeRate,
      isJapanDetected,
      setLocale,
      setCurrency,
      toggleLocale,
      toggleCurrency,
      t: (key: string) => TRANSLATIONS[locale][key] ?? key,
      lt: (text: LocalizedText) => text[locale],
      formatPrice: (usd: number, jpy: number) =>
        currency === 'JPY'
          ? `¥${resolveAccurateJpy(usd, jpy).toLocaleString('en-US')}`
          : `$${resolveAccurateUsd(usd, jpy).toLocaleString('en-US')}`,
    }),
    [locale, currency, exchangeRate, isJapanDetected],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
};

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used inside LocaleProvider');
  return ctx;
}
