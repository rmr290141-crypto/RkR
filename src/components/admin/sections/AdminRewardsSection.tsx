import React, {useMemo, useState} from 'react';
import {
  Award,
  Calendar,
  Check,
  Crown,
  Gift,
  History,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  Language,
  MembershipStatus,
  StoreItem,
  VipTier,
  VirtualGift,
} from '../../../types/app.ts';
import type {
  AdminUserRecord,
  AdminVipPlan,
  MembershipBenefit,
  MembershipLevelKey,
  MembershipTransactionRecord,
} from '../../../types/admin.ts';
import {ADMIN_TRANSLATIONS} from '../../../i18n/adminTranslations.ts';
import {BottomSheet} from '../../ui/BottomSheet.tsx';
import {AdminConfirmDialog} from '../AdminConfirmDialog.tsx';

type VipSubTab = 'packages' | 'benefits' | 'members' | 'history';

const LEVEL_OPTIONS: Array<{key: MembershipLevelKey; label: string}> = [
  {key: 'vip', label: 'VIP Gold'},
  {key: 'svip1', label: 'SVIP 1'},
  {key: 'svip2', label: 'SVIP 2'},
  {key: 'svip3', label: 'SVIP 3'},
];

function formatLevelBadge(code?: string | null): string {
  if (!code || code === 'none') return 'NONE';
  if (code === 'vip') return 'VIP';
  if (code === 'svip1') return 'SVIP 1';
  if (code === 'svip2') return 'SVIP 2';
  if (code === 'svip3') return 'SVIP 3';
  return code.toUpperCase();
}

function formatExpiry(iso?: string | null): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Date(parsed).toISOString().slice(0, 10);
}

interface AdminRewardsSectionProps {
  language: Language;
  isOwner: boolean;
  canManageMemberships: boolean;
  canManageRewards: boolean;
  vipPlans: AdminVipPlan[];
  svipLevelBenefits: Record<MembershipLevelKey, MembershipBenefit[]>;
  membershipTransactions: MembershipTransactionRecord[];
  users: AdminUserRecord[];
  gifts: VirtualGift[];
  storeItems: StoreItem[];
  onUpsertVipPlan: (plan: Partial<AdminVipPlan>) => Promise<void>;
  onDeleteVipPlan: (planId: string, reason: string) => Promise<void>;
  onUpsertMembershipBenefit: (payload: {
    scope: 'level' | 'plan';
    targetId: string;
    benefit: Partial<MembershipBenefit>;
  }) => Promise<void>;
  onToggleMembershipBenefit: (payload: {
    scope: 'level' | 'plan';
    targetId: string;
    benefitId: string;
    enabled?: boolean;
  }) => Promise<void>;
  onManageUserMembership: (
    userId: string,
    payload: {
      action: 'grant' | 'upgrade' | 'downgrade' | 'extend' | 'set_expiry' | 'cancel';
      packageId?: string;
      levelCode?: MembershipLevelKey;
      durationDays?: number;
      extraDays?: number;
      customExpiryDate?: string;
      reason: string;
    }
  ) => Promise<void>;
  onUpdateUserRewards: (
    userId: string,
    payload: {
      level: number;
      xp: number;
      vipTier: VipTier;
      grantBadgeId?: string;
    }
  ) => Promise<void>;
  onSaveGift: (gift: VirtualGift) => Promise<void>;
  onSaveStoreItem: (item: StoreItem) => Promise<void>;
}

export const AdminRewardsSection: React.FC<AdminRewardsSectionProps> = ({
  language,
  isOwner,
  canManageMemberships,
  canManageRewards,
  vipPlans,
  svipLevelBenefits,
  membershipTransactions,
  users,
  gifts,
  storeItems,
  onUpsertVipPlan,
  onDeleteVipPlan,
  onUpsertMembershipBenefit,
  onToggleMembershipBenefit,
  onManageUserMembership,
  onUpdateUserRewards,
  onSaveGift,
  onSaveStoreItem,
}) => {
  const t = ADMIN_TRANSLATIONS[language];
  const [vipTab, setVipTab] = useState<VipSubTab>('packages');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Package create/edit modal state
  const [planModal, setPlanModal] = useState<Partial<AdminVipPlan> | null>(null);
  const [deletePlanTarget, setDeletePlanTarget] = useState<AdminVipPlan | null>(null);

  // SVIP 1/2/3 & VIP per-level benefit state
  const [benefitLevel, setBenefitLevel] = useState<MembershipLevelKey>('svip1');
  const [newBenefitEn, setNewBenefitEn] = useState('');
  const [newBenefitBn, setNewBenefitBn] = useState('');

  // Member search & manual action modal state
  const [memberSearch, setMemberSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MembershipStatus>('all');
  const [memberModal, setMemberModal] = useState<{
    user: AdminUserRecord;
    mode: 'grant_tier' | 'extend' | 'set_expiry';
    action: 'grant' | 'upgrade' | 'downgrade' | 'extend' | 'set_expiry';
    levelCode: MembershipLevelKey;
    packageId: string;
    durationDays: number;
    extraDays: number;
    customExpiryDate: string;
    reason: string;
  } | null>(null);
  const [cancelMemberTarget, setCancelMemberTarget] = useState<AdminUserRecord | null>(null);

  // History filter
  const [historySearch, setHistorySearch] = useState('');
  const [historyActionFilter, setHistoryActionFilter] = useState<string>('all');

  // Legacy Level/XP/Badges & Gifts/Store state (preserved)
  const [selectedUserId, setSelectedUserId] = useState(users[0]?.id || '');
  const selectedUser = users.find((u) => u.id === selectedUserId) || users[0];
  const [levelVal, setLevelVal] = useState(selectedUser?.level || 1);
  const [xpVal, setXpVal] = useState(selectedUser?.xp || 0);
  const [vipVal, setVipVal] = useState<VipTier>(selectedUser?.vipTier || 'none');
  const [badgeId, setBadgeId] = useState('');
  const [giftModal, setGiftModal] = useState<VirtualGift | null>(null);
  const [itemModal, setItemModal] = useState<StoreItem | null>(null);

  const runAction = async (fn: () => Promise<void>) => {
    setActionError(null);
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== 'all' && u.membershipStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        u.id.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        u.handle.toLowerCase().includes(q)
      );
    });
  }, [users, memberSearch, statusFilter]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return membershipTransactions.filter((tx) => {
      if (historyActionFilter !== 'all' && tx.action !== historyActionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        tx.userId.toLowerCase().includes(q) ||
        tx.userName.toLowerCase().includes(q) ||
        tx.packageName.toLowerCase().includes(q) ||
        tx.reason.toLowerCase().includes(q)
      );
    });
  }, [membershipTransactions, historySearch, historyActionFilter]);

  const handleSelectUser = (uid: string) => {
    setSelectedUserId(uid);
    const u = users.find((x) => x.id === uid);
    if (u) {
      setLevelVal(u.level);
      setXpVal(u.xp);
      setVipVal(u.vipTier);
    }
  };

  const openMemberActionModal = (
    user: AdminUserRecord,
    mode: 'grant_tier' | 'extend' | 'set_expiry'
  ) => {
    const defaultLevel: MembershipLevelKey =
      user.vipLevelCode !== 'none' ? user.vipLevelCode : 'vip';
    const matchingPlan = vipPlans.find((p) => p.levelCode === defaultLevel) || vipPlans[0];
    setMemberModal({
      user,
      mode,
      action:
        mode === 'extend'
          ? 'extend'
          : mode === 'set_expiry'
            ? 'set_expiry'
            : user.membershipStatus === 'active'
              ? 'upgrade'
              : 'grant',
      levelCode: defaultLevel,
      packageId: matchingPlan?.id || '',
      durationDays: matchingPlan?.durationDays || 30,
      extraDays: 30,
      customExpiryDate:
        user.membershipExpiresAt && !Number.isNaN(Date.parse(user.membershipExpiresAt))
          ? new Date(user.membershipExpiresAt).toISOString().slice(0, 10)
          : new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      reason: '',
    });
  };

  return (
    <div className="space-y-6">
      {/* VIP & SVIP Full Control Center */}
      <section className="rounded-3xl border border-purple-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-pink-600" />
              <h2 className="font-display text-lg font-bold text-[#1E1128]">
                {t.vipFullControlTitle}
              </h2>
            </div>
            <p className="text-xs text-purple-900/70">
              {language === 'bn'
                ? 'VIP ও SVIP 1/2/3 প্যাকেজ, আলাদা সুবিধা, মেয়াদ, সদস্য নিয়ন্ত্রণ এবং অডিট লগ।'
                : 'Manage VIP & SVIP 1/2/3 packages, separate benefits, member tiers, manual expiry dates, and audit-logged history.'}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isOwner ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>
                  {language === 'bn' ? 'মেইন সুপার অ্যাডমিন (পূর্ণ নিয়ন্ত্রণ)' : 'Owner Unrestricted Control'}
                </span>
              </span>
            ) : canManageMemberships ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-100 text-purple-950 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-pink-600" />
                <span>
                  {language === 'bn' ? 'অনুমতিপ্রাপ্ত অ্যাডমিন (manage_memberships)' : 'Permitted Staff (manage_memberships)'}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {language === 'bn' ? 'শুধু দেখার অনুমতি' : 'Read-Only (Needs manage_memberships)'}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Sub-tab Strip */}
        <div className="flex flex-wrap gap-2 border-b border-purple-100 pb-3">
          {(
            [
              {id: 'packages', label: t.vipPackagesSubtab, icon: Crown, count: vipPlans.length},
              {id: 'benefits', label: t.vipBenefitsSubtab, icon: Sparkles},
              {
                id: 'members',
                label: t.vipMembersSubtab,
                icon: Users,
                count: users.filter((u) => u.membershipStatus === 'active').length,
              },
              {
                id: 'history',
                label: t.vipHistorySubtab,
                icon: History,
                count: membershipTransactions.length,
              },
            ] as Array<{
              id: VipSubTab;
              label: string;
              icon: React.ComponentType<{className?: string}>;
              count?: number;
            }>
          ).map((item) => {
            const Icon = item.icon;
            const active = vipTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setVipTab(item.id);
                  setActionError(null);
                }}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-gradient-to-r from-pink-600 to-purple-700 text-white'
                    : 'bg-[#F8F4FA] text-purple-950 hover:bg-purple-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {typeof item.count === 'number' && (
                  <span
                    className={`font-mono-num text-[10px] px-1.5 py-0.5 rounded-md ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-purple-950'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {actionError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
            {actionError}
          </div>
        )}

        {/* SUBTAB 1: PACKAGES (CREATE, EDIT, DELETE, ENABLE/DISABLE) */}
        {vipTab === 'packages' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-purple-900/75">
                {language === 'bn'
                  ? 'VIP ও SVIP (SVIP 1, SVIP 2, SVIP 3) প্যাকেজ তৈরি, মূল্য ও মেয়াদ পরিবর্তন বা বন্ধ করুন।'
                  : 'Create, edit, enable/disable VIP and SVIP packages with custom Coins/BDT/USD prices and duration.'}
              </p>
              {canManageMemberships && (
                <button
                  type="button"
                  onClick={() =>
                    setPlanModal({
                      id: '',
                      tier: 'svip',
                      levelCode: 'svip1',
                      titleEn: '',
                      titleBn: '',
                      priceCoins: 1200,
                      priceBdt: 450,
                      priceUsd: 4.49,
                      durationDays: 30,
                      monthlyCoins: 1200,
                      xpMultiplier: 1.5,
                      enabled: true,
                      badgeColor: 'purple',
                    })
                  }
                  className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {language === 'bn' ? 'নতুন VIP/SVIP প্যাকেজ' : 'Create VIP/SVIP Package'}
                  </span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {vipPlans.map((plan) => (
                <div
                  key={plan.id}
                  className={`rounded-2xl border p-4 space-y-3 ${
                    plan.enabled
                      ? 'border-purple-200 bg-[#FAF6FD]'
                      : 'border-purple-100 bg-slate-50/70 opacity-85'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-pink-600 to-purple-700 text-white text-[10px] font-bold">
                          {formatLevelBadge(plan.levelCode)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            plan.enabled
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {plan.enabled ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-[#1E1128] mt-1.5">
                        {language === 'bn' ? plan.titleBn : plan.titleEn}
                      </h3>
                    </div>

                    <div className="text-right font-mono-num shrink-0">
                      <p className="text-sm font-bold text-pink-700">
                        {plan.priceCoins.toLocaleString()} Coins
                      </p>
                      <p className="text-[11px] text-purple-900/70">
                        ৳{plan.priceBdt.toLocaleString()} · ${plan.priceUsd.toFixed(2)} ·{' '}
                        {plan.durationDays}d
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-purple-900/75 bg-white rounded-xl px-3 py-2 border border-purple-100">
                    <span>XP Boost: {plan.xpMultiplier}x</span>
                    <span>
                      Benefits: {plan.benefits.filter((b) => b.enabled).length}/
                      {plan.benefits.length} active
                    </span>
                  </div>

                  {/* Per-package benefit toggles */}
                  <div className="space-y-1.5">
                    {plan.benefits.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between gap-2 bg-white rounded-xl px-3 py-2 border border-purple-100/80 text-xs"
                      >
                        <span
                          className={`min-w-0 truncate ${
                            b.enabled
                              ? 'text-[#1E1128]'
                              : 'line-through text-purple-900/45'
                          }`}
                        >
                          {language === 'bn' ? b.titleBn : b.titleEn}
                        </span>
                        <button
                          type="button"
                          disabled={!canManageMemberships || busy}
                          onClick={() =>
                            runAction(() =>
                              onToggleMembershipBenefit({
                                scope: 'plan',
                                targetId: plan.id,
                                benefitId: b.id,
                                enabled: !b.enabled,
                              })
                            )
                          }
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 ${
                            b.enabled
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {b.enabled ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Package action buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {canManageMemberships && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setPlanModal({...plan})}
                          className="min-h-[38px] px-3.5 rounded-xl bg-white border border-purple-200 text-xs font-semibold text-purple-950 hover:bg-purple-50"
                        >
                          {language === 'bn' ? 'এডিট করুন' : 'Edit Package'}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(() =>
                              onUpsertVipPlan({...plan, enabled: !plan.enabled})
                            )
                          }
                          className="min-h-[38px] px-3.5 rounded-xl bg-white border border-purple-200 text-xs font-semibold text-purple-950 hover:bg-purple-50"
                        >
                          {plan.enabled
                            ? language === 'bn'
                              ? 'বন্ধ করুন'
                              : 'Disable'
                            : language === 'bn'
                              ? 'চালু করুন'
                              : 'Enable'}
                        </button>
                      </>
                    )}
                    {isOwner ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDeletePlanTarget(plan)}
                        className="min-h-[38px] px-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-1 ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.deletePackageBtn}</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-purple-900/55 ml-auto">
                        {t.ownerOnlyTag}: Delete
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUBTAB 2: SEPARATE VIP, SVIP 1, SVIP 2, SVIP 3 BENEFITS */}
        {vipTab === 'benefits' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {LEVEL_OPTIONS.map((lvl) => (
                <button
                  key={lvl.key}
                  type="button"
                  onClick={() => setBenefitLevel(lvl.key)}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-bold border transition-colors ${
                    benefitLevel === lvl.key
                      ? 'bg-[#1E1128] text-white border-[#1E1128]'
                      : 'bg-[#FAF6FD] text-purple-950 border-purple-200 hover:bg-purple-100'
                  }`}
                >
                  {lvl.label} ({svipLevelBenefits[lvl.key]?.length || 0})
                </button>
              ))}
            </div>

            {canManageMemberships && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newBenefitEn.trim()) return;
                  runAction(async () => {
                    await onUpsertMembershipBenefit({
                      scope: 'level',
                      targetId: benefitLevel,
                      benefit: {
                        titleEn: newBenefitEn.trim(),
                        titleBn: newBenefitBn.trim() || newBenefitEn.trim(),
                        enabled: true,
                      },
                    });
                    setNewBenefitEn('');
                    setNewBenefitBn('');
                  });
                }}
                className="rounded-2xl border border-purple-100 bg-[#FAF6FD] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
              >
                <div>
                  <label className="block text-[11px] font-semibold text-purple-900/75 mb-1">
                    {formatLevelBadge(benefitLevel)} Benefit (English)
                  </label>
                  <input
                    type="text"
                    required
                    value={newBenefitEn}
                    onChange={(e) => setNewBenefitEn(e.target.value)}
                    placeholder="e.g. Custom 3D arrival entrance"
                    className="w-full h-10 px-3 rounded-xl border border-purple-200 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-purple-900/75 mb-1">
                    Benefit (বাংলা - ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={newBenefitBn}
                    onChange={(e) => setNewBenefitBn(e.target.value)}
                    placeholder="যেমন: স্পেশাল এন্ট্রি ব্যানার"
                    className="w-full h-10 px-3 rounded-xl border border-purple-200 bg-white text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="h-10 px-4 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {language === 'bn'
                      ? `${formatLevelBadge(benefitLevel)} সুবিধা যোগ করুন`
                      : `Add to ${formatLevelBadge(benefitLevel)}`}
                  </span>
                </button>
              </form>
            )}

            <div className="divide-y divide-purple-100 rounded-2xl border border-purple-100 overflow-hidden">
              {(svipLevelBenefits[benefitLevel] || []).map((benefit) => (
                <div
                  key={benefit.id}
                  className="px-4 py-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Check
                        className={`w-4 h-4 shrink-0 ${
                          benefit.enabled ? 'text-pink-600' : 'text-slate-400'
                        }`}
                      />
                      <p
                        className={`text-xs sm:text-sm font-semibold ${
                          benefit.enabled
                            ? 'text-[#1E1128]'
                            : 'line-through text-purple-900/45'
                        }`}
                      >
                        {benefit.titleEn}
                      </p>
                    </div>
                    <p className="text-[11px] text-purple-900/65 pl-6">
                      {benefit.titleBn}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pl-6 sm:pl-0 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                        benefit.enabled
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {benefit.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                    {canManageMemberships && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAction(() =>
                            onToggleMembershipBenefit({
                              scope: 'level',
                              targetId: benefitLevel,
                              benefitId: benefit.id,
                              enabled: !benefit.enabled,
                            })
                          )
                        }
                        className="min-h-[36px] px-3 rounded-xl border border-purple-200 bg-[#FAF6FD] text-xs font-semibold text-purple-950 hover:bg-purple-100"
                      >
                        {benefit.enabled ? 'Disable Benefit' : 'Enable Benefit'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUBTAB 3: MEMBERS DIRECTORY & MANUAL ACTIONS */}
        {vipTab === 'members' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-purple-900/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder={
                    language === 'bn'
                      ? 'SJ-ID, নাম বা @username দিয়ে খুঁজুন...'
                      : 'Search member by SJ-ID, name, or @username...'
                  }
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-purple-200 bg-[#FAF6FD] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | MembershipStatus)}
                className="h-11 px-3.5 rounded-xl border border-purple-200 bg-white text-xs font-semibold text-purple-950"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active VIP/SVIP</option>
                <option value="expired">Expired</option>
                <option value="cancelled">Cancelled</option>
                <option value="none">No Membership</option>
              </select>
            </div>

            <div className="space-y-3">
              {filteredMembers.map((u) => {
                const statusBadgeCls =
                  u.membershipStatus === 'active'
                    ? 'bg-emerald-100 text-emerald-800'
                    : u.membershipStatus === 'expired'
                      ? 'bg-amber-100 text-amber-800'
                      : u.membershipStatus === 'cancelled'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-100 text-slate-700';

                return (
                  <div
                    key={u.id}
                    className="rounded-2xl border border-purple-100 bg-[#FAF6FD] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display text-sm font-bold text-[#1E1128]">
                          {u.name}
                        </span>
                        <span className="font-mono-num text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white border border-purple-100 text-purple-950">
                          {u.id}
                        </span>
                        <span className="text-xs text-purple-900/70">{u.handle}</span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-pink-600 to-purple-700 text-white text-[10px] font-bold">
                          {formatLevelBadge(u.vipLevelCode)}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${statusBadgeCls}`}>
                          {u.membershipStatus}
                        </span>
                        {u.membershipPackageName && (
                          <span className="text-purple-950 font-medium">
                            {u.membershipPackageName}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 font-mono-num text-[11px] text-purple-900/75">
                          <Calendar className="w-3 h-3 text-pink-600" />
                          Expiry: {formatExpiry(u.membershipExpiresAt)}
                        </span>
                      </div>
                    </div>

                    {canManageMemberships && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => openMemberActionModal(u, 'grant_tier')}
                          className="min-h-[38px] px-3 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold"
                        >
                          {u.membershipStatus === 'active'
                            ? language === 'bn'
                              ? 'আপগ্রেড / ডাউনগ্রেড'
                              : 'Grant / Upgrade / Downgrade'
                            : language === 'bn'
                              ? 'VIP/SVIP দিন'
                              : 'Grant Membership'}
                        </button>
                        <button
                          type="button"
                          disabled={busy || u.vipLevelCode === 'none'}
                          onClick={() => openMemberActionModal(u, 'extend')}
                          className="min-h-[38px] px-3 rounded-xl bg-white border border-purple-200 text-xs font-semibold text-purple-950 disabled:opacity-45"
                        >
                          {language === 'bn' ? 'মেয়াদ বাড়ান' : 'Extend'}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => openMemberActionModal(u, 'set_expiry')}
                          className="min-h-[38px] px-3 rounded-xl bg-white border border-purple-200 text-xs font-semibold text-purple-950"
                        >
                          {language === 'bn' ? 'মেয়াদের তারিখ' : 'Set Expiry'}
                        </button>
                        {u.membershipStatus === 'active' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setCancelMemberTarget(u)}
                            className="min-h-[38px] px-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700"
                          >
                            {language === 'bn' ? 'বাতিল করুন' : 'Cancel'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredMembers.length === 0 && (
                <p className="text-center py-6 text-xs text-purple-900/65">
                  No members matched your search or status filter.
                </p>
              )}
            </div>
          </div>
        )}

        {/* SUBTAB 4: MEMBERSHIP PURCHASES, RENEWALS & TRANSACTIONS */}
        {vipTab === 'history' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-purple-900/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search transactions by user, SJ-ID, package, or reason..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-purple-200 bg-[#FAF6FD] text-xs font-medium"
                />
              </div>
              <select
                value={historyActionFilter}
                onChange={(e) => setHistoryActionFilter(e.target.value)}
                className="h-11 px-3.5 rounded-xl border border-purple-200 bg-white text-xs font-semibold text-purple-950"
              >
                <option value="all">All Actions</option>
                <option value="purchase">Purchases</option>
                <option value="renewal">Renewals</option>
                <option value="grant">Admin Grants</option>
                <option value="upgrade">Upgrades</option>
                <option value="downgrade">Downgrades</option>
                <option value="extend">Extensions</option>
                <option value="expiry_change">Expiry Edits</option>
                <option value="cancel">Cancellations</option>
              </select>
            </div>

            <div className="divide-y divide-purple-100 rounded-2xl border border-purple-100 overflow-hidden">
              {filteredHistory.map((tx) => (
                <div
                  key={tx.id}
                  className="px-4 py-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-950 text-[10px] font-bold uppercase">
                        {tx.action.replace('_', ' ')}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-pink-50 text-pink-700 text-[10px] font-bold">
                        {formatLevelBadge(tx.levelCode)}
                      </span>
                      <span className="text-xs font-bold text-[#1E1128]">
                        {tx.userName} ({tx.userId})
                      </span>
                    </div>
                    <p className="text-xs text-purple-950 font-medium truncate">
                      {tx.packageName} · {tx.reason}
                    </p>
                    <p className="text-[11px] text-purple-900/65">
                      By: {tx.performedByName} ({tx.performedByRole}) · Expiry:{' '}
                      {formatExpiry(tx.expiresAt)}
                    </p>
                  </div>

                  <div className="text-left sm:text-right font-mono-num shrink-0">
                    <p className="text-xs font-bold text-pink-700">
                      {tx.amountCoins > 0
                        ? `${tx.amountCoins.toLocaleString()} Coins`
                        : `${tx.durationDays} Days`}
                    </p>
                    <p className="text-[11px] text-purple-900/65">{tx.createdAt}</p>
                  </div>
                </div>
              ))}
              {filteredHistory.length === 0 && (
                <p className="text-center py-6 text-xs text-purple-900/65 bg-white">
                  No membership transactions found.
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* User Levels, XP, Crowns, Medals & Badges (Preserved) */}
      <section className="rounded-2xl border border-purple-100 bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-purple-700" />
          <h2 className="font-display text-base font-bold text-[#1E1128]">
            {language === 'bn'
              ? 'ইউজার লেভেল, XP, ক্রাউন ও ব্যাজ পরিচালনা'
              : 'User Levels, XP, Crowns, Medals & Badges'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">User</label>
            <select
              value={selectedUserId}
              onChange={(e) => handleSelectUser(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-purple-200 bg-white text-xs font-semibold"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.id})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Level</label>
            <input
              type="number"
              min={1}
              max={200}
              value={levelVal}
              onChange={(e) => setLevelVal(Number(e.target.value))}
              className="w-full h-11 px-3 rounded-xl border border-purple-200 text-xs font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">XP</label>
            <input
              type="number"
              min={0}
              value={xpVal}
              onChange={(e) => setXpVal(Number(e.target.value))}
              className="w-full h-11 px-3 rounded-xl border border-purple-200 text-xs font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">VIP / SVIP</label>
            <select
              value={vipVal}
              onChange={(e) => setVipVal(e.target.value as VipTier)}
              className="w-full h-11 px-3 rounded-xl border border-purple-200 bg-white text-xs font-semibold"
            >
              <option value="none">None</option>
              <option value="vip">VIP Gold</option>
              <option value="svip">SVIP Royal</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <select
            value={badgeId}
            onChange={(e) => setBadgeId(e.target.value)}
            className="h-11 px-3 rounded-xl border border-purple-200 bg-[#FAF7FC] text-xs font-semibold"
          >
            <option value="">-- Optional: Grant Badge / Medal / Crown --</option>
            <option value="badge-founder">Early Voice Host (Badge)</option>
            <option value="medal-harmony">Harmony Medal (Medal)</option>
            <option value="crown-rose">Rose Crown (Crown)</option>
          </select>

          {canManageRewards && selectedUser && (
            <button
              type="button"
              onClick={() =>
                onUpdateUserRewards(selectedUser.id, {
                  level: levelVal,
                  xp: xpVal,
                  vipTier: vipVal,
                  grantBadgeId: badgeId || undefined,
                })
              }
              className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold"
            >
              {language === 'bn' ? 'রিওয়ার্ড আপডেট করুন' : 'Save User Rewards'}
            </button>
          )}
        </div>
      </section>

      {/* Virtual Gifts & Store Items (Preserved) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-purple-100 bg-white overflow-hidden">
          <div className="p-4 border-b border-purple-100/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4 text-pink-600" />
              <h2 className="font-display text-sm font-bold text-[#1E1128]">
                {language === 'bn' ? 'ভার্চুয়াল গিফট তালিকা' : 'Virtual Gifts'} ({gifts.length})
              </h2>
            </div>
            {canManageRewards && (
              <button
                type="button"
                onClick={() =>
                  setGiftModal({
                    id: '',
                    nameEn: '',
                    nameBn: '',
                    coinCost: 50,
                    diamondYield: 40,
                    tier: 'classic',
                    artType: 'rose',
                  })
                }
                className="min-h-[36px] px-3 rounded-xl bg-pink-600 text-white text-xs font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Gift</span>
              </button>
            )}
          </div>
          <div className="divide-y divide-purple-100/80 max-h-72 overflow-y-auto">
            {gifts.map((g) => (
              <div key={g.id} className="px-4 py-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-[#1E1128]">
                    {language === 'bn' ? g.nameBn : g.nameEn}
                  </p>
                  <p className="text-purple-900/65 font-mono-num">
                    {g.coinCost} coins → {g.diamondYield} diamonds · {g.tier}
                  </p>
                </div>
                {canManageRewards && (
                  <button
                    type="button"
                    onClick={() => setGiftModal({...g})}
                    className="px-3 py-1.5 rounded-lg border border-purple-200 font-semibold text-purple-950"
                  >
                    Edit
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-purple-100 bg-white overflow-hidden">
          <div className="p-4 border-b border-purple-100/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-purple-700" />
              <h2 className="font-display text-sm font-bold text-[#1E1128]">
                {language === 'bn' ? 'স্টোর আইটেম' : 'Store Items'} ({storeItems.length})
              </h2>
            </div>
            {canManageRewards && (
              <button
                type="button"
                onClick={() =>
                  setItemModal({
                    id: '',
                    nameEn: '',
                    nameBn: '',
                    category: 'frame',
                    priceCoins: 300,
                    previewColor: 'from-pink-500 to-purple-600',
                    descriptionEn: 'Custom decorative item',
                    descriptionBn: 'বিশেষ আইটেম',
                  })
                }
                className="min-h-[36px] px-3 rounded-xl bg-purple-700 text-white text-xs font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            )}
          </div>
          <div className="divide-y divide-purple-100/80 max-h-72 overflow-y-auto">
            {storeItems.map((it) => (
              <div key={it.id} className="px-4 py-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-[#1E1128]">
                    {language === 'bn' ? it.nameBn : it.nameEn}
                  </p>
                  <p className="text-purple-900/65 font-mono-num">
                    {it.category} · {it.priceCoins} coins
                  </p>
                </div>
                {canManageRewards && (
                  <button
                    type="button"
                    onClick={() => setItemModal({...it})}
                    className="px-3 py-1.5 rounded-lg border border-purple-200 font-semibold text-purple-950"
                  >
                    Edit
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* VIP / SVIP Package Create & Edit Modal */}
      <BottomSheet
        open={planModal !== null}
        onClose={() => setPlanModal(null)}
        title={planModal?.id ? 'Edit VIP / SVIP Package' : 'Create VIP / SVIP Package'}
      >
        {planModal && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await runAction(async () => {
                await onUpsertVipPlan(planModal);
                setPlanModal(null);
              });
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-xs font-semibold mb-1">Membership Level</label>
              <select
                value={planModal.levelCode || 'vip'}
                onChange={(e) => {
                  const lvl = e.target.value as MembershipLevelKey;
                  setPlanModal({
                    ...planModal,
                    levelCode: lvl,
                    tier: lvl === 'vip' ? 'vip' : 'svip',
                  });
                }}
                className="w-full h-11 px-3 rounded-xl border border-purple-200 bg-white text-sm font-semibold"
              >
                <option value="vip">VIP Gold</option>
                <option value="svip1">SVIP 1</option>
                <option value="svip2">SVIP 2</option>
                <option value="svip3">SVIP 3</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Package Name (EN)</label>
                <input
                  type="text"
                  required
                  value={planModal.titleEn || ''}
                  onChange={(e) => setPlanModal({...planModal, titleEn: e.target.value})}
                  placeholder="e.g. SVIP 2 Royal (30 Days)"
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Package Name (BN)</label>
                <input
                  type="text"
                  value={planModal.titleBn || ''}
                  onChange={(e) => setPlanModal({...planModal, titleBn: e.target.value})}
                  placeholder="যেমন: এসভিআইপি ২ রয়্যাল"
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Price (Coins)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={planModal.priceCoins ?? 600}
                  onChange={(e) =>
                    setPlanModal({
                      ...planModal,
                      priceCoins: Number(e.target.value),
                      monthlyCoins: Number(e.target.value),
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Price (BDT ৳)</label>
                <input
                  type="number"
                  min={0}
                  value={planModal.priceBdt ?? 0}
                  onChange={(e) =>
                    setPlanModal({...planModal, priceBdt: Number(e.target.value)})
                  }
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Price (USD $)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={planModal.priceUsd ?? 0}
                  onChange={(e) =>
                    setPlanModal({...planModal, priceUsd: Number(e.target.value)})
                  }
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Duration (Days)</label>
                <input
                  type="number"
                  min={1}
                  max={3650}
                  required
                  value={planModal.durationDays ?? 30}
                  onChange={(e) =>
                    setPlanModal({...planModal, durationDays: Number(e.target.value)})
                  }
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">XP Multiplier</label>
                <input
                  type="number"
                  step="0.05"
                  min={1}
                  max={10}
                  value={planModal.xpMultiplier ?? 1.25}
                  onChange={(e) =>
                    setPlanModal({...planModal, xpMultiplier: Number(e.target.value)})
                  }
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-sm font-semibold"
            >
              {planModal.id ? 'Save Package Changes' : 'Create VIP / SVIP Package'}
            </button>
          </form>
        )}
      </BottomSheet>

      {/* Owner-Only Delete VIP/SVIP Package Confirmation */}
      <AdminConfirmDialog
        open={deletePlanTarget !== null}
        language={language}
        title="Delete VIP / SVIP Package"
        description={
          deletePlanTarget
            ? `Permanently delete "${deletePlanTarget.titleEn}" (${formatLevelBadge(deletePlanTarget.levelCode)})? Existing active members keep their remaining validity, and this deletion is permanently audited.`
            : ''
        }
        confirmLabel={t.deletePackageBtn}
        danger
        onClose={() => setDeletePlanTarget(null)}
        onConfirm={(reason) => {
          if (!deletePlanTarget) return;
          const targetId = deletePlanTarget.id;
          setDeletePlanTarget(null);
          runAction(() => onDeleteVipPlan(targetId, reason));
        }}
      />

      {/* Member Grant / Upgrade / Downgrade / Extend / Set Expiry Modal */}
      <BottomSheet
        open={memberModal !== null}
        onClose={() => setMemberModal(null)}
        title={
          memberModal
            ? `${memberModal.user.name} (${memberModal.user.id})`
            : 'Manage Member'
        }
      >
        {memberModal && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await runAction(async () => {
                await onManageUserMembership(memberModal.user.id, {
                  action: memberModal.action,
                  packageId: memberModal.packageId || undefined,
                  levelCode: memberModal.levelCode,
                  durationDays: memberModal.durationDays,
                  extraDays: memberModal.extraDays,
                  customExpiryDate: memberModal.customExpiryDate,
                  reason: memberModal.reason,
                });
                setMemberModal(null);
              });
            }}
            className="space-y-3"
          >
            {memberModal.mode === 'grant_tier' && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {(['grant', 'upgrade', 'downgrade'] as const).map((act) => (
                    <button
                      key={act}
                      type="button"
                      onClick={() => setMemberModal({...memberModal, action: act})}
                      className={`min-h-[38px] rounded-xl text-xs font-bold uppercase border ${
                        memberModal.action === act
                          ? 'bg-gradient-to-r from-pink-600 to-purple-700 text-white border-transparent'
                          : 'bg-[#FAF6FD] text-purple-950 border-purple-200'
                      }`}
                    >
                      {act}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Select Package (optional or pick level below)
                  </label>
                  <select
                    value={memberModal.packageId}
                    onChange={(e) => {
                      const pkg = vipPlans.find((p) => p.id === e.target.value);
                      setMemberModal({
                        ...memberModal,
                        packageId: e.target.value,
                        levelCode: pkg ? pkg.levelCode : memberModal.levelCode,
                        durationDays: pkg ? pkg.durationDays : memberModal.durationDays,
                      });
                    }}
                    className="w-full h-11 px-3 rounded-xl border border-purple-200 bg-white text-xs font-semibold"
                  >
                    <option value="">-- Custom Level Assignment --</option>
                    {vipPlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.titleEn} ({formatLevelBadge(p.levelCode)} · {p.durationDays}d)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Target Level</label>
                    <select
                      value={memberModal.levelCode}
                      onChange={(e) =>
                        setMemberModal({
                          ...memberModal,
                          levelCode: e.target.value as MembershipLevelKey,
                        })
                      }
                      className="w-full h-11 px-3 rounded-xl border border-purple-200 bg-white text-xs font-semibold"
                    >
                      <option value="vip">VIP Gold</option>
                      <option value="svip1">SVIP 1</option>
                      <option value="svip2">SVIP 2</option>
                      <option value="svip3">SVIP 3</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Duration (Days)</label>
                    <input
                      type="number"
                      min={1}
                      max={3650}
                      required
                      value={memberModal.durationDays}
                      onChange={(e) =>
                        setMemberModal({
                          ...memberModal,
                          durationDays: Number(e.target.value),
                        })
                      }
                      className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
                    />
                  </div>
                </div>
              </>
            )}

            {memberModal.mode === 'extend' && (
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Add Extension Days
                </label>
                <input
                  type="number"
                  min={1}
                  max={3650}
                  required
                  value={memberModal.extraDays}
                  onChange={(e) =>
                    setMemberModal({...memberModal, extraDays: Number(e.target.value)})
                  }
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
                />
              </div>
            )}

            {memberModal.mode === 'set_expiry' && (
              <div>
                <label className="block text-xs font-semibold mb-1">
                  New Manual Expiry Date
                </label>
                <input
                  type="date"
                  required
                  value={memberModal.customExpiryDate}
                  onChange={(e) =>
                    setMemberModal({
                      ...memberModal,
                      customExpiryDate: e.target.value,
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1">
                Mandatory Audit Reason
              </label>
              <textarea
                rows={2}
                required
                minLength={3}
                value={memberModal.reason}
                onChange={(e) =>
                  setMemberModal({...memberModal, reason: e.target.value})
                }
                placeholder="Explain why this membership change is being made..."
                className="w-full rounded-xl border border-purple-200 bg-[#FAF6FD] p-3 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-sm font-semibold"
            >
              Confirm & Record in Audit Log
            </button>
          </form>
        )}
      </BottomSheet>

      {/* Cancel Membership Confirmation */}
      <AdminConfirmDialog
        open={cancelMemberTarget !== null}
        language={language}
        title="Cancel User Membership"
        description={
          cancelMemberTarget
            ? `Immediately cancel ${cancelMemberTarget.name} (${cancelMemberTarget.id})'s ${formatLevelBadge(cancelMemberTarget.vipLevelCode)} membership?`
            : ''
        }
        confirmLabel="Cancel Membership"
        danger
        onClose={() => setCancelMemberTarget(null)}
        onConfirm={(reason) => {
          if (!cancelMemberTarget) return;
          const uid = cancelMemberTarget.id;
          setCancelMemberTarget(null);
          runAction(() =>
            onManageUserMembership(uid, {
              action: 'cancel',
              reason,
            })
          );
        }}
      />

      {/* Gift Editor Modal */}
      <BottomSheet
        open={giftModal !== null}
        onClose={() => setGiftModal(null)}
        title={giftModal?.id ? 'Edit Gift' : 'New Virtual Gift'}
      >
        {giftModal && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await onSaveGift(giftModal);
              setGiftModal(null);
            }}
            className="space-y-3"
          >
            <input
              type="text"
              required
              placeholder="Gift Name (EN)"
              value={giftModal.nameEn}
              onChange={(e) => setGiftModal({...giftModal, nameEn: e.target.value})}
              className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm"
            />
            <input
              type="text"
              placeholder="Gift Name (BN)"
              value={giftModal.nameBn}
              onChange={(e) => setGiftModal({...giftModal, nameBn: e.target.value})}
              className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={1}
                placeholder="Coin Cost"
                value={giftModal.coinCost}
                onChange={(e) =>
                  setGiftModal({...giftModal, coinCost: Number(e.target.value)})
                }
                className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
              />
              <input
                type="number"
                min={1}
                placeholder="Diamond Yield"
                value={giftModal.diamondYield}
                onChange={(e) =>
                  setGiftModal({...giftModal, diamondYield: Number(e.target.value)})
                }
                className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-pink-600 text-white text-sm font-semibold"
            >
              Save Gift
            </button>
          </form>
        )}
      </BottomSheet>

      {/* Store Item Editor Modal */}
      <BottomSheet
        open={itemModal !== null}
        onClose={() => setItemModal(null)}
        title={itemModal?.id ? 'Edit Store Item' : 'New Store Item'}
      >
        {itemModal && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await onSaveStoreItem(itemModal);
              setItemModal(null);
            }}
            className="space-y-3"
          >
            <input
              type="text"
              required
              placeholder="Item Name (EN)"
              value={itemModal.nameEn}
              onChange={(e) => setItemModal({...itemModal, nameEn: e.target.value})}
              className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm"
            />
            <input
              type="text"
              placeholder="Item Name (BN)"
              value={itemModal.nameBn}
              onChange={(e) => setItemModal({...itemModal, nameBn: e.target.value})}
              className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={itemModal.category}
                onChange={(e) =>
                  setItemModal({
                    ...itemModal,
                    category: e.target.value as StoreItem['category'],
                  })
                }
                className="w-full h-11 px-3 rounded-xl border border-purple-200 bg-white text-sm"
              >
                <option value="frame">Frame</option>
                <option value="mic_ring">Mic Ring</option>
                <option value="entrance">Entrance</option>
                <option value="bubble">Bubble</option>
              </select>
              <input
                type="number"
                min={1}
                placeholder="Price Coins"
                value={itemModal.priceCoins}
                onChange={(e) =>
                  setItemModal({...itemModal, priceCoins: Number(e.target.value)})
                }
                className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-purple-700 text-white text-sm font-semibold"
            >
              Save Store Item
            </button>
          </form>
        )}
      </BottomSheet>
    </div>
  );
};
