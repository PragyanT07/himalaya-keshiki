import React from 'react';
import { Mountain } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

interface PhotoPlaceholderFrameProps {
  title?: string;
  subtitle?: string;
  variant?: 'dark' | 'light';
  compact?: boolean;
  className?: string;
}

export const PhotoPlaceholderFrame: React.FC<PhotoPlaceholderFrameProps> = ({
  title,
  subtitle,
  variant = 'dark',
  compact = false,
  className = '',
}) => {
  const { locale } = useLocale();
  const isDark = variant === 'dark';

  const defaultSub =
    subtitle ??
    (locale === 'ja'
      ? '写真未登録 · Visual Photo Edit で追加可能'
      : 'Photo Placeholder · Add via Visual Photo Edit');

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center p-4 text-center select-none ${
        isDark
          ? 'bg-gradient-to-br from-[#0D1628] via-[#131F36] to-[#090E1A] text-slate-200'
          : 'bg-gradient-to-br from-[#F4F6FA] via-[#E9EEF5] to-[#E2E8F0] text-[#0F1B2E]'
      } ${className}`}
    >
      <div
        className={`flex items-center justify-center rounded-md border ${
          compact ? 'h-8 w-8' : 'h-11 w-11'
        } ${
          isDark
            ? 'border-[#C69214]/40 bg-white/[0.04] text-[#E6B85C]'
            : 'border-[#0F1B2E]/15 bg-white/80 text-[#D9381E]'
        }`}
      >
        <Mountain className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
      </div>

      {!compact && (
        <>
          {title && (
            <div
              className={`mt-3 max-w-xs line-clamp-2 text-sm font-medium ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              } ${isDark ? 'text-white/90' : 'text-[#0F1B2E]'}`}
            >
              {title}
            </div>
          )}
          <div
            className={`mt-1 max-w-xs text-[11px] tracking-wide ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {defaultSub}
          </div>
        </>
      )}
    </div>
  );
};
