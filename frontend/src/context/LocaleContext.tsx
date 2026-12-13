import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Currency, Locale, LocalizedText } from '../types/expedition';
import { TRANSLATIONS } from '../i18n/translations';
import { fetchSiteContent } from '../services/api';

interface LocaleContextValue {
  locale: Locale;
  currency: Currency;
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

export const LocaleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = localStorage.getItem(STORAGE_LOCALE_KEY);
    if (saved === 'ja' || saved === 'en') return saved;
    return 'ja';
  });

  const [currency, setCurrencyState] = useState<Currency>(() => {
    const saved = localStorage.getItem(STORAGE_CURRENCY_KEY);
    if (saved === 'JPY' || saved === 'USD') return saved;
    return 'JPY';
  });

  useEffect(() => {
    const hasManualLocale = localStorage.getItem(STORAGE_LOCALE_MANUAL_KEY) === '1';
    const hasManualCurrency = localStorage.getItem(STORAGE_CURRENCY_MANUAL_KEY) === '1';
    if (hasManualLocale && hasManualCurrency) return;

    fetchSiteContent()
      .then((res) => {
        if (!res?.settings) return;
        if (!hasManualLocale && (res.settings.defaultLocale === 'ja' || res.settings.defaultLocale === 'en')) {
          setLocaleState(res.settings.defaultLocale);
        }
        if (!hasManualCurrency && (res.settings.defaultCurrency === 'JPY' || res.settings.defaultCurrency === 'USD')) {
          setCurrencyState(res.settings.defaultCurrency);
        }
      })
      .catch(() => {});
  }, []);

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
      setLocale,
      setCurrency,
      toggleLocale,
      toggleCurrency,
      t: (key: string) => TRANSLATIONS[locale][key] ?? key,
      lt: (text: LocalizedText) => text[locale],
      formatPrice: (usd: number, jpy: number) =>
        currency === 'JPY'
          ? `¥${jpy.toLocaleString('en-US')}`
          : `$${usd.toLocaleString('en-US')}`,
    }),
    [locale, currency],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
};

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used inside LocaleProvider');
  return ctx;
}
