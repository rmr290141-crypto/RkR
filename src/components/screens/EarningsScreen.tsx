import React from 'react';
import {ArrowLeft, CheckCircle2, CircleDashed, Gem, TrendingUp} from 'lucide-react';
import {Language, WalletSnapshot} from '../../types/app';
import {DEMO_EARNINGS_WEEKLY} from '../../data/demoData';
import {TRANSLATIONS} from '../../i18n/translations';
import {DemoNoticeBanner} from '../ui/DemoNoticeBanner';

interface EarningsScreenProps {
  language: Language;
  wallet: WalletSnapshot;
  onBack: () => void;
  onOpenWallet: () => void;
}

export const EarningsScreen: React.FC<EarningsScreenProps> = ({
  language,
  wallet,
  onBack,
  onOpenWallet,
}) => {
  const t = TRANSLATIONS[language];
  const maxDiamonds = Math.max(...DEMO_EARNINGS_WEEKLY.map((d) => d.diamonds));
  const weeklyTotal = DEMO_EARNINGS_WEEKLY.reduce((acc, d) => acc + d.diamonds, 0);
  const demoUsdEstimate = (wallet.diamonds * 0.005).toFixed(2);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-purple-950 hover:bg-purple-50"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1E1128]">
              {t.earningsTitle}
            </h1>
            <p className="text-[11px] font-bold text-pink-700">
              {t.earningsDemoTag}
            </p>
          </div>
        </div>
      </div>

      <DemoNoticeBanner
        title={t.earningsDemoTag}
        body={
          language === 'bn'
            ? 'এই ড্যাশবোর্ডের সমস্ত সংখ্যা ও চার্ট শুধুমাত্র ডেমো প্রদর্শনের জন্য। আসল আয় ও উত্তোলনের জন্য ভেরিফায়েড ব্যাকএন্ড পেমেন্ট গেটওয়ে যুক্ত করতে হবে।'
            : 'All earnings metrics, charts, and USD estimates below are clearly labeled demo data only. Real creator payouts require verified backend accounting and KYC.'
        }
      />

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-purple-100 bg-white p-4 space-y-1">
          <p className="text-xs text-purple-900/70">
            {language === 'bn' ? 'বর্তমান ডায়মন্ড (ডেমো)' : 'Current Diamonds (Demo)'}
          </p>
          <p className="font-mono-num text-2xl font-bold text-purple-900 flex items-center gap-2">
            <Gem className="w-5 h-5 text-purple-600" />
            {wallet.diamonds.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-white p-4 space-y-1">
          <p className="text-xs text-purple-900/70">
            {language === 'bn' ? 'সাপ্তাহিক গিফট প্রাপ্তি (ডেমো)' : '7-Day Gift Diamonds (Demo)'}
          </p>
          <p className="font-mono-num text-2xl font-bold text-pink-700 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-pink-600" />
            {weeklyTotal.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-white p-4 space-y-1">
          <p className="text-xs text-purple-900/70">
            {language === 'bn' ? 'আনুমানিক ডেমো মূল্য' : 'Simulated Demo Estimate'}
          </p>
          <p className="font-mono-num text-2xl font-bold text-[#1E1128]">
            ${demoUsdEstimate} <span className="text-xs font-normal text-purple-900/60">USD (Demo)</span>
          </p>
        </div>
      </div>

      {/* Weekly Chart */}
      <section className="rounded-2xl border border-purple-100 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#1E1128]">
            {language === 'bn' ? 'সাপ্তাহিক ডায়মন্ড চার্ট (ডেমো)' : 'Weekly Diamonds Trend (Demo)'}
          </h2>
          <span className="text-xs font-mono-num text-purple-900/60">
            Sat – Fri
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4">
          {DEMO_EARNINGS_WEEKLY.map((item) => {
            const pct = Math.round((item.diamonds / maxDiamonds) * 100);
            return (
              <div key={item.dayEn} className="flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-[10px] font-mono-num font-semibold text-purple-900/75">
                  {item.diamonds}
                </span>
                <div className="w-full max-w-[36px] flex-1 flex items-end bg-[#F8F4FA] rounded-xl overflow-hidden">
                  <div
                    style={{height: `${pct}%`}}
                    className="w-full bg-gradient-to-t from-purple-700 to-pink-500 rounded-t-xl transition-all"
                  />
                </div>
                <span className="text-[11px] font-semibold text-[#1E1128]">
                  {language === 'bn' ? item.dayBn : item.dayEn}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Backend Payout Readiness Checklist */}
      <section className="rounded-2xl border border-purple-100 bg-white p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[#1E1128]">
            {language === 'bn' ? 'পেআউট প্রস্তুতি চেকলিস্ট' : 'Production Payout Readiness'}
          </h2>
          <button
            type="button"
            onClick={onOpenWallet}
            className="text-xs font-semibold text-pink-700 hover:underline"
          >
            {t.walletTitle}
          </button>
        </div>

        <div className="space-y-2.5 text-xs">
          {[
            {
              done: true,
              en: 'Read-only client wallet snapshot & immutable ledger contract',
              bn: 'রিড-ওনলি ক্লায়েন্ট ওয়ালেট ও অপরিবর্তনীয় লেজার আর্কিটেকচার',
            },
            {
              done: false,
              en: 'Server-side double-entry Postgres / Cloud SQL settlement API',
              bn: 'সার্ভার-সাইড ডাবল-এন্ট্রি ডাটাবেস সেটেলমেন্ট API',
            },
            {
              done: false,
              en: 'Identity (KYC) & verified bKash / Bank payout gateway',
              bn: 'আইডেন্টিটি (KYC) ও ভেরিফায়েড বিকাশ / ব্যাংক পেআউট গেটওয়ে',
            },
          ].map((row) => (
            <div key={row.en} className="flex items-center gap-2.5 text-purple-950">
              {row.done ? (
                <CheckCircle2 className="w-4 h-4 text-purple-700 shrink-0" />
              ) : (
                <CircleDashed className="w-4 h-4 text-pink-600 shrink-0" />
              )}
              <span>{language === 'bn' ? row.bn : row.en}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
