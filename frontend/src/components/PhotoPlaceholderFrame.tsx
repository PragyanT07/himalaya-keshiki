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
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-4 text-center select-none ${
        isDark
          ? 'bg-[radial-gradient(ellipse_at_top_right,rgba(217,56,30,0.14),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(198,146,20,0.12),transparent_55%),linear-gradient(145deg,#0B1324_0%,#13203A_55%,#090F1D_100%)] text-slate-200'
          : 'bg-[radial-gradient(ellipse_at_top_right,rgba(217,56,30,0.06),transparent_55%),linear-gradient(145deg,#F6F8FC_0%,#EBF0F7_60%,#E2E8F2_100%)] text-[#0F1B2E]'
      } ${className}`}
    >
      {/* Subtle Alpine Ridge Contour Line */}
      {!compact && (
        <svg
          aria-hidden="true"
          viewBox="0 0 400 120"
          className={`pointer-events-none absolute inset-x-0 bottom-0 w-full ${
            isDark ? 'opacity-20' : 'opacity-15'
          }`}
          preserveAspectRatio="none"
        >
          <path
            d="M0 110 L65 72 L120 88 L205 28 L275 74 L330 48 L400 95 L400 120 L0 120 Z"
            fill={isDark ? '#1E3358' : '#CBD5E1'}
          />
          <path
            d="M0 110 L65 72 L120 88 L205 28 L275 74 L330 48 L400 95"
            fill="none"
            stroke="#C69214"
            strokeWidth="1.5"
          />
        </svg>
      )}

      <div
        className={`relative z-10 flex items-center justify-center rounded-md border shadow-sm ${
          compact ? 'h-8 w-8' : 'h-11 w-11'
        } ${
          isDark
            ? 'border-[#C69214]/45 bg-[#0A1222]/80 text-[#E6B85C]'
            : 'border-[#0F1B2E]/15 bg-white/90 text-[#D9381E]'
        }`}
      >
        <Mountain className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
      </div>

      {!compact && (
        <div className="relative z-10 mt-3 flex flex-col items-center">
          {title && (
            <div
              className={`max-w-xs line-clamp-2 text-sm font-medium ${
                locale === 'ja' ? 'font-mincho' : 'font-serif'
              } ${isDark ? 'text-white/95' : 'text-[#0F1B2E]'}`}
            >
              {title}
            </div>
          )}
          <div
            className={`mt-1 max-w-xs text-[11px] tracking-wide ${
              isDark ? 'text-slate-300/80' : 'text-slate-500'
            }`}
          >
            {defaultSub}
          </div>
        </div>
      )}
    </div>
  );
};
