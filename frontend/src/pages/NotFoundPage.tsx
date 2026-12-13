import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export const NotFoundPage: React.FC = () => {
  const { locale } = useLocale();

  return (
    <section className="flex min-h-[75vh] items-center justify-center bg-[#F8FAFC] px-4 py-20 text-[#0F1B2E]">
      <div className="mx-auto max-w-xl rounded-lg border border-slate-200/90 bg-white p-8 text-center shadow-[0_16px_48px_rgba(15,27,46,0.06)] sm:p-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-md bg-[#D9381E] font-mincho text-2xl font-semibold text-white">
          山
        </div>

        <div className="mt-5 text-[13px] font-semibold uppercase tracking-[0.18em] text-[#9A6B16] tabular-nums">
          404 · WAYPOINT NOT FOUND
        </div>

        <h1
          className={`mt-2 text-3xl font-medium text-[#0F1B2E] sm:text-4xl ${
            locale === 'ja' ? 'font-mincho font-semibold' : 'font-serif'
          }`}
        >
          {locale === 'ja'
            ? 'お探しの尾根・ページが見つかりません'
            : 'Off the Marked Trail'}
        </h1>

        <p className="mt-3 text-base leading-relaxed text-slate-600">
          {locale === 'ja'
            ? '指定されたURLは移動または削除された可能性があります。ベースキャンプへ戻り、ヒマラヤの遠征ルートをご覧ください。'
            : 'The coordinates you requested do not match an active expedition dossier. Return to Base Camp to explore our 2027 Himalayan routes.'}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-md bg-[#D9381E] px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(217,56,30,0.22)] transition-colors hover:bg-[#B91C1C]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{locale === 'ja' ? 'ベースキャンプへ戻る' : 'Return to Base Camp'}</span>
          </Link>

          <Link
            to="/trek/everest-base-camp-kala-patthar"
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-[#F8FAFC] px-5 py-3 text-sm font-medium text-[#0F1B2E] transition-colors hover:bg-[#0E1729] hover:text-white"
          >
            <Compass className="h-4 w-4 text-[#D9381E]" />
            <span>{locale === 'ja' ? 'EBC 14日間ドシエ' : 'Everest Base Camp'}</span>
          </Link>
        </div>
      </div>
    </section>
  );
};
