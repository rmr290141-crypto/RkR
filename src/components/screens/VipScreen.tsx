import React, {useState} from 'react';
import {ArrowLeft, Calendar, Check, Crown, RefreshCw, Shield} from 'lucide-react';
import type {
  Language,
  MembershipLevelCode,
  MembershipStatus,
  VipTier,
} from '../../types/app.ts';
import type {
  AdminVipPlan,
  MembershipBenefit,
  MembershipLevelKey,
} from '../../types/admin.ts';
import {TRANSLATIONS} from '../../i18n/translations.ts';

interface VipScreenProps {
  language: Language;
  plans: AdminVipPlan[];
  svipLevelBenefits?: Record<MembershipLevelKey, MembershipBenefit[]>;
  currentTier: VipTier;
  currentLevelCode?: MembershipLevelCode;
  membershipStatus?: MembershipStatus;
  membershipExpiresAt?: string | null;
  coinBalance: number;
  onBack: () => void;
  onPurchaseMembership: (packageId: string) => Promise<{
    ok: boolean;
    error?: string;
    action?: 'purchase' | 'renewal';
    expiresAt?: string | null;
  }>;
}

function getGradientForLevel(levelCode: MembershipLevelKey): string {
  if (levelCode === 'vip') return 'from-pink-600 to-rose-500';
  if (levelCode === 'svip1') return 'from-fuchsia-600 to-pink-600';
  if (levelCode === 'svip2') return 'from-purple-700 via-fuchsia-700 to-pink-600';
  return 'from-violet-900 via-purple-800 to-fuchsia-600';
}

function formatLevelName(levelCode?: MembershipLevelCode): string {
  if (!levelCode || levelCode === 'none') return 'NONE';
  if (levelCode === 'vip') return 'VIP';
  if (levelCode === 'svip1') return 'SVIP 1';
  if (levelCode === 'svip2') return 'SVIP 2';
  return 'SVIP 3';
}

function formatDateShort(iso?: string | null): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Date(parsed).toISOString().slice(0, 10);
}

export const VipScreen: React.FC<VipScreenProps> = ({
  language,
  plans,
  svipLevelBenefits,
  currentTier,
  currentLevelCode,
  membershipStatus,
  membershipExpiresAt,
  coinBalance,
  onBack,
  onPurchaseMembership,
}) => {
  const t = TRANSLATIONS[language];
  const [msg, setMsg] = useState<{text: string; error?: boolean} | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const effectiveLevel: MembershipLevelCode =
    currentLevelCode || (currentTier === 'vip' ? 'vip' : currentTier === 'svip' ? 'svip1' : 'none');
  const isMembershipActive =
    membershipStatus === 'active' || (membershipStatus === undefined && currentTier !== 'none');

  const handlePurchase = async (plan: AdminVipPlan) => {
    setSubmittingId(plan.id);
    setMsg(null);
    const res = await onPurchaseMembership(plan.id);
    setSubmittingId(null);
    if (!res.ok) {
      setMsg({
        error: true,
        text:
          res.error ||
          (language === 'bn'
            ? 'মেম্বারশিপ সক্রিয় করা যায়নি। পর্যাপ্ত কয়েন আছে কিনা যাচাই করুন।'
            : 'Could not activate membership. Check your coin balance.'),
      });
      return;
    }
    const lvlLabel = formatLevelName(plan.levelCode);
    setMsg({
      text:
        res.action === 'renewal'
          ? language === 'bn'
            ? `${lvlLabel} মেম্বারশিপ নবায়ন হয়েছে (মেয়াদ: ${formatDateShort(res.expiresAt)})।`
            : `${lvlLabel} membership renewed through ${formatDateShort(res.expiresAt)}.`
          : language === 'bn'
            ? `${lvlLabel} মেম্বারশিপ সক্রিয় হয়েছে (মেয়াদ: ${formatDateShort(res.expiresAt)})।`
            : `${lvlLabel} membership activated through ${formatDateShort(res.expiresAt)}.`,
    });
  };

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
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1E1128]">
            {t.vipTitle}
          </h1>
        </div>
        <span className="font-mono-num text-xs font-semibold text-pink-700">
          {coinBalance.toLocaleString()} {t.coinsLabel}
        </span>
      </div>

      {/* Live Server Membership Status Banner */}
      <div className="rounded-2xl border border-purple-200 bg-gradient-to-r from-[#FAF5FD] to-pink-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-purple-900/70">
              {language === 'bn' ? 'আপনার বর্তমান মেম্বারশিপ' : 'Your Current Membership'}
            </p>
            <p className="font-display text-sm sm:text-base font-bold text-[#1E1128]">
              {isMembershipActive
                ? `${formatLevelName(effectiveLevel)} · ${language === 'bn' ? 'সক্রিয়' : 'Active'}`
                : membershipStatus === 'expired'
                  ? `${formatLevelName(effectiveLevel)} · ${language === 'bn' ? 'মেয়াদ শেষ' : 'Expired'}`
                  : membershipStatus === 'cancelled'
                    ? language === 'bn'
                      ? 'বাতিলকৃত'
                      : 'Cancelled'
                    : language === 'bn'
                      ? 'কোনো VIP/SVIP সক্রিয় নেই'
                      : 'No Active VIP / SVIP Membership'}
            </p>
          </div>
        </div>

        {membershipExpiresAt && (
          <div className="inline-flex items-center gap-1.5 text-xs font-mono-num font-semibold text-purple-950 bg-white px-3 py-1.5 rounded-xl border border-purple-100">
            <Calendar className="w-3.5 h-3.5 text-pink-600" />
            <span>
              {language === 'bn' ? 'মেয়াদ:' : 'Expires:'} {formatDateShort(membershipExpiresAt)}
            </span>
          </div>
        )}
      </div>

      {msg && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
            msg.error
              ? 'border-rose-200 bg-rose-50 text-rose-900'
              : 'border-pink-200 bg-pink-50 text-pink-950'
          }`}
        >
          {msg.text}
        </div>
      )}

      {plans.length === 0 ? (
        <div className="rounded-3xl border border-purple-100 bg-white p-8 text-center text-sm text-purple-900/70">
          {language === 'bn'
            ? 'বর্তমানে কোনো সক্রিয় VIP/SVIP প্যাকেজ নেই।'
            : 'No VIP or SVIP packages are currently enabled by the Super Admin.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {plans.map((plan) => {
            const isCurrentActiveLevel =
              isMembershipActive && effectiveLevel === plan.levelCode;
            const levelConfigMap = new Map(
              (svipLevelBenefits?.[plan.levelCode] || []).map((b) => [b.id, b.enabled])
            );
            const activeBenefits = plan.benefits.filter((b) => {
              if (!b.enabled) return false;
              const override = levelConfigMap.get(b.id);
              return override === undefined ? true : override;
            });

            return (
              <div
                key={plan.id}
                className="rounded-3xl border border-purple-100 bg-white overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div
                    className={`bg-gradient-to-r ${getGradientForLevel(plan.levelCode)} text-white p-5 space-y-2`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/95">
                        <Crown className="w-4 h-4" />
                        {formatLevelName(plan.levelCode)}
                      </span>
                      {isCurrentActiveLevel && (
                        <span className="text-xs font-semibold bg-white/20 px-2.5 py-0.5 rounded-full">
                          {t.activeLabel}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-xl font-bold">
                      {language === 'bn' ? plan.titleBn : plan.titleEn}
                    </h2>
                    <p className="font-mono-num text-sm text-pink-100">
                      {plan.priceCoins.toLocaleString()} {t.coinsLabel} · {plan.durationDays}{' '}
                      {language === 'bn' ? 'দিন' : 'days'} (৳{plan.priceBdt.toLocaleString()} / $
                      {plan.priceUsd.toFixed(2)})
                    </p>
                  </div>

                  <ul className="p-5 space-y-2.5">
                    <li className="flex items-start gap-2.5 text-xs font-semibold text-purple-900">
                      <Check className="w-4 h-4 text-pink-600 shrink-0 mt-0.5" />
                      <span>
                        {plan.xpMultiplier}x {language === 'bn' ? 'লেভেল XP বুস্ট' : 'Level XP Boost'}
                      </span>
                    </li>
                    {activeBenefits.map((perk) => (
                      <li
                        key={perk.id}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-[#2A1838]"
                      >
                        <Check className="w-4 h-4 text-pink-600 shrink-0 mt-0.5" />
                        <span>{language === 'bn' ? perk.titleBn : perk.titleEn}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 pt-0">
                  <button
                    type="button"
                    disabled={submittingId !== null}
                    onClick={() => handlePurchase(plan)}
                    className={`w-full min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                      isCurrentActiveLevel
                        ? 'bg-gradient-to-r from-pink-600 to-purple-700 text-white hover:opacity-95'
                        : 'bg-[#1E1128] text-white hover:bg-purple-950'
                    }`}
                  >
                    {isCurrentActiveLevel ? (
                      <RefreshCw className="w-4 h-4" />
                    ) : (
                      <Shield className="w-4 h-4" />
                    )}
                    <span>
                      {submittingId === plan.id
                        ? language === 'bn'
                          ? 'প্রক্রিয়া চলছে...'
                          : 'Processing...'
                        : isCurrentActiveLevel
                          ? language === 'bn'
                            ? `মেয়াদ বাড়ান (+${plan.durationDays} দিন)`
                            : `Renew (+${plan.durationDays} Days)`
                          : language === 'bn'
                            ? `${formatLevelName(plan.levelCode)} সক্রিয় করুন`
                            : `Activate ${formatLevelName(plan.levelCode)}`}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
