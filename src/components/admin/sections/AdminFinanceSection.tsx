import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Edit3,
  Gem,
  Lock,
  MessageCircle,
  Package,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import type {Language} from '../../../types/app.ts';
import type {
  AdminDashboardBundle,
  AdminTransactionRecord,
  AdminUserRecord,
  CurrencyPackage,
  GatewayHealthStatus,
  ManualPaymentRequest,
  PaymentContactConfig,
} from '../../../types/admin.ts';
import {ADMIN_TRANSLATIONS} from '../../../i18n/adminTranslations.ts';
import {BottomSheet} from '../../ui/BottomSheet.tsx';
import {AdminConfirmDialog} from '../AdminConfirmDialog.tsx';

interface AdminFinanceSectionProps {
  language: Language;
  isOwner: boolean;
  canManageBalances: boolean;
  canManagePackages: boolean;
  users: AdminUserRecord[];
  analytics: AdminDashboardBundle['analytics'];
  packages: CurrencyPackage[];
  transactions: AdminTransactionRecord[];
  manualPaymentRequests: ManualPaymentRequest[];
  paymentContactConfig: PaymentContactConfig;
  gatewayHealth: GatewayHealthStatus;
  onAdjustBalance: (payload: {
    userId: string;
    currency: 'coins' | 'diamonds';
    operation: 'add' | 'deduct';
    amount: number;
    reason: string;
    idempotencyKey: string;
  }) => Promise<void>;
  onReviewManualPayment: (
    requestId: string,
    decision: 'approve' | 'reject',
    note: string
  ) => Promise<void>;
  onUpdatePaymentContactConfig: (config: PaymentContactConfig) => Promise<void>;
  onSavePackage: (pkg: CurrencyPackage) => Promise<void>;
  onTogglePackage: (packageId: string) => Promise<void>;
  onDeletePackage: (packageId: string, reason: string) => Promise<void>;
  onRefundTransaction: (txId: string, reason: string) => Promise<void>;
}

const EMPTY_PACKAGE: CurrencyPackage = {
  id: '',
  currency: 'coins',
  nameEn: '',
  nameBn: '',
  quantity: 500,
  bonusQuantity: 50,
  priceUsd: 1.99,
  priceBdt: 220,
  enabled: true,
};

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `idem-${crypto.randomUUID()}`;
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const AdminFinanceSection: React.FC<AdminFinanceSectionProps> = ({
  language,
  isOwner,
  canManageBalances,
  canManagePackages,
  users,
  analytics,
  packages,
  transactions,
  manualPaymentRequests,
  paymentContactConfig,
  gatewayHealth,
  onAdjustBalance,
  onReviewManualPayment,
  onUpdatePaymentContactConfig,
  onSavePackage,
  onTogglePackage,
  onDeletePackage,
  onRefundTransaction,
}) => {
  const t = ADMIN_TRANSLATIONS[language];

  // Owner Contact & Payment Numbers Draft State
  const [contactDraft, setContactDraft] = useState<PaymentContactConfig>(
    paymentContactConfig
  );
  useEffect(() => {
    setContactDraft(paymentContactConfig);
  }, [paymentContactConfig]);
  const [contactSaving, setContactSaving] = useState(false);
  const [contactStatus, setContactStatus] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [reviewDialog, setReviewDialog] = useState<{
    req: ManualPaymentRequest;
    decision: 'approve' | 'reject';
  } | null>(null);

  // Coin & Diamond Balance Adjustment State
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string>(users[0]?.id ?? '');
  const [currency, setCurrency] = useState<'coins' | 'diamonds'>('coins');
  const [operation, setOperation] = useState<'add' | 'deduct'>('add');
  const [customAmount, setCustomAmount] = useState<string>('500');
  const [adjustReason, setAdjustReason] = useState<string>('');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    createIdempotencyKey()
  );
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);
  const [adjustFeedback, setAdjustFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Package & Transaction Filters / Dialogs
  const [editingPkg, setEditingPkg] = useState<CurrencyPackage | null>(null);
  const [pkgError, setPkgError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CurrencyPackage | null>(null);
  const [refundTarget, setRefundTarget] = useState<AdminTransactionRecord | null>(null);
  const [txFilter, setTxFilter] = useState<
    'all' | 'coins' | 'diamonds' | 'admin' | 'purchases' | 'refunds'
  >('all');

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        u.handle.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const selectedUser =
    users.find((u) => u.id === selectedUserId) ?? filteredUsers[0] ?? users[0] ?? null;

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (txFilter === 'coins') return tx.currency === 'coins';
      if (txFilter === 'diamonds') return tx.currency === 'diamonds';
      if (txFilter === 'admin') {
        return tx.kind === 'admin_grant' || tx.kind === 'admin_deduct';
      }
      if (txFilter === 'purchases') return tx.kind === 'package_purchase';
      if (txFilter === 'refunds') return tx.kind === 'refund' || tx.status === 'refunded';
      return true;
    });
  }, [transactions, txFilter]);

  const resetIdempotency = () => {
    setIdempotencyKey(createIdempotencyKey());
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || adjustSubmitting || !canManageBalances) return;
    setAdjustFeedback(null);

    const parsedAmount = Math.floor(Number(customAmount));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setAdjustFeedback({
        type: 'err',
        text:
          language === 'bn'
            ? 'সঠিক ধনাত্মক সংখ্যা লিখুন।'
            : 'Please enter a valid positive whole number.',
      });
      return;
    }

    if (adjustReason.trim().length < 3) {
      setAdjustFeedback({
        type: 'err',
        text:
          language === 'bn'
            ? 'কারণ কমপক্ষে ৩ অক্ষরের হতে হবে।'
            : 'Please provide a clear reason (minimum 3 characters).',
      });
      return;
    }

    setAdjustSubmitting(true);
    try {
      await onAdjustBalance({
        userId: selectedUser.id,
        currency,
        operation,
        amount: parsedAmount,
        reason: adjustReason.trim(),
        idempotencyKey,
      });
      setAdjustFeedback({
        type: 'ok',
        text:
          language === 'bn'
            ? `${selectedUser.name} (${selectedUser.id})-এর ${currency === 'coins' ? 'কয়েন' : 'ডায়মন্ড'} সফলভাবে ${operation === 'add' ? 'যোগ' : 'কমানো'} হয়েছে (${operation === 'add' ? '+' : '-'}${parsedAmount.toLocaleString()})।`
            : `Server verified: ${operation === 'add' ? '+' : '-'}${parsedAmount.toLocaleString()} ${currency} updated for ${selectedUser.name} (${selectedUser.id}).`,
      });
      setAdjustReason('');
      resetIdempotency();
    } catch (err) {
      setAdjustFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to adjust balance.',
      });
    } finally {
      setAdjustSubmitting(false);
    }
  };

  const handleSavePkg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPkg) return;
    setPkgError(null);
    try {
      await onSavePackage(editingPkg);
      setEditingPkg(null);
    } catch (err) {
      setPkgError(err instanceof Error ? err.message : 'Failed to save package.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Financial Summary KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-pink-100 bg-white p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-purple-900/70">
            <span>{t.totalCoinsLabel}</span>
            <Coins className="w-4 h-4 text-pink-600" />
          </div>
          <p className="font-mono-num text-2xl font-bold text-[#1E1128]">
            {analytics.coinsInCirculation.toLocaleString()}
          </p>
          <p className="text-[11px] text-purple-900/60">
            {language === 'bn' ? 'সকল ইউজারের মোট কয়েন' : 'Across all user wallets'}
          </p>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-white p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-purple-900/70">
            <span>{t.totalDiamondsLabel}</span>
            <Gem className="w-4 h-4 text-purple-700" />
          </div>
          <p className="font-mono-num text-2xl font-bold text-[#1E1128]">
            {analytics.diamondsInCirculation.toLocaleString()}
          </p>
          <p className="text-[11px] text-purple-900/60">
            {language === 'bn' ? 'সকল ইউজারের মোট ডায়মন্ড' : 'Across all user wallets'}
          </p>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-white p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-purple-900/70">
            <span>{t.totalPackagesLabel}</span>
            <Package className="w-4 h-4 text-pink-600" />
          </div>
          <p className="font-mono-num text-2xl font-bold text-[#1E1128]">
            {analytics.totalPackages}
          </p>
          <p className="text-[11px] text-purple-900/60">
            {analytics.activePackages} {language === 'bn' ? 'টি সক্রিয়' : 'active in store'}
          </p>
        </div>

        <div className="rounded-2xl border border-purple-100 bg-white p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-purple-900/70">
            <span>{t.totalSalesLabel}</span>
            <TrendingUp className="w-4 h-4 text-purple-700" />
          </div>
          <p className="font-mono-num text-2xl font-bold text-pink-700">
            ৳{analytics.totalDemoRevenueBdt.toLocaleString()}
          </p>
          <p className="text-[11px] text-purple-900/60 font-mono-num">
            ${analytics.totalDemoRevenueUsd.toFixed(2)} USD · {analytics.verifiedSalesCount}{' '}
            {language === 'bn' ? 'টি অর্ডার' : 'orders'}
          </p>
        </div>
      </section>

      {/* Owner-Only Manual bKash & Nagad Payment Verification Queue */}
      <section className="rounded-2xl border border-pink-200/80 bg-white overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-purple-100/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#1E1128]">
              {t.pendingPaymentsTitle} ({analytics.pendingPaymentRequestsCount})
            </h2>
            <p className="text-xs text-purple-900/70 mt-0.5">
              {language === 'bn'
                ? 'কোনো পেমেন্ট যাচাই ছাড়া কয়েন যোগ হয় না। Owner Transaction ID মিলিয়ে অনুমোদন দিলে Wallet-এ কয়েন যোগ হবে।'
                : 'Coins are never auto-credited. Owner must verify each bKash/Nagad Transaction ID before approving.'}
            </p>
          </div>
          {!isOwner && (
            <span className="text-xs font-semibold text-purple-800/80 flex items-center gap-1 shrink-0">
              <Lock className="w-3.5 h-3.5" />
              {t.ownerOnlyTag}
            </span>
          )}
        </div>

        <div className="divide-y divide-purple-100/80">
          {manualPaymentRequests.length === 0 ? (
            <p className="p-6 text-center text-xs text-purple-900/60">
              {language === 'bn'
                ? 'এখনো কোনো bKash/Nagad পেমেন্ট অনুরোধ জমা পড়েনি।'
                : 'No manual bKash/Nagad payment requests submitted yet.'}
            </p>
          ) : (
            manualPaymentRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs sm:text-sm font-bold text-[#1E1128]">
                      {req.userName} ({req.userId})
                    </span>
                    <span className="font-mono-num text-xs sm:text-sm font-bold text-pink-700">
                      +{req.quantity.toLocaleString()} {req.currency} · ৳{req.amountBdt}
                    </span>
                    <span className="text-xs font-semibold text-purple-900">
                      ({req.method === 'bkash' ? 'bKash Personal' : 'Nagad Personal'}:{' '}
                      {req.targetNumber})
                    </span>
                  </div>
                  <p className="text-xs font-mono-num text-[#1E1128]">
                    <span className="font-sans font-semibold text-purple-900/75">
                      TrxID:
                    </span>{' '}
                    <span className="font-bold text-pink-700">{req.transactionId}</span> ·{' '}
                    <span className="font-sans font-semibold text-purple-900/75">
                      Sender:
                    </span>{' '}
                    {req.senderNumber} · {req.createdAt}
                  </p>
                  {req.reviewNote && (
                    <p className="text-[11px] text-purple-900/75">
                      Review ({req.reviewedBy}): {req.reviewNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {req.status === 'pending_verification' ? (
                    isOwner ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setReviewDialog({req, decision: 'approve'})
                          }
                          className="min-h-[38px] px-3.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{t.approvePaymentBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setReviewDialog({req, decision: 'reject'})
                          }
                          className="min-h-[38px] px-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{t.rejectPaymentBtn}</span>
                        </button>
                      </>
                    ) : (
                      <span className="text-xs font-semibold text-amber-700 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Pending Owner Approval
                      </span>
                    )
                  ) : (
                    <span
                      className={`text-xs font-semibold flex items-center gap-1 ${
                        req.status === 'approved'
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {req.status === 'approved' ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      <span>
                        {req.status === 'approved'
                          ? language === 'bn'
                            ? 'অনুমোদিত'
                            : 'Approved'
                          : language === 'bn'
                            ? 'বাতিল'
                            : 'Rejected'}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Owner-Only Editable Payment Numbers, WhatsApp & Owner Contact Info */}
      <section className="rounded-2xl border border-purple-100 bg-white p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#1E1128]">
              {t.paymentNumbersTitle}
            </h2>
            <p className="text-xs text-purple-900/70 mt-0.5">
              {language === 'bn'
                ? 'এখান থেকে Owner-এর নাম, Gmail, bKash, Nagad এবং WhatsApp নম্বর যেকোনো সময় পরিবর্তন করা যাবে।'
                : 'Update Owner details, bKash Personal, Nagad Personal, and WhatsApp contact numbers anytime (Owner Only).'}
            </p>
          </div>
          {!isOwner && (
            <span className="text-xs font-semibold text-purple-800/80 flex items-center gap-1 shrink-0">
              <Lock className="w-3.5 h-3.5" />
              {t.ownerOnlyTag}
            </span>
          )}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!isOwner || contactSaving) return;
            setContactStatus(null);
            setContactSaving(true);
            try {
              await onUpdatePaymentContactConfig(contactDraft);
              setContactStatus({
                type: 'ok',
                text:
                  language === 'bn'
                    ? 'পেমেন্ট ও যোগাযোগের সব নম্বর সফলভাবে আপডেট হয়েছে।'
                    : 'Payment & contact numbers saved and synced to the app.',
              });
            } catch (err) {
              setContactStatus({
                type: 'err',
                text:
                  err instanceof Error
                    ? err.message
                    : 'Failed to update contact numbers.',
              });
            } finally {
              setContactSaving(false);
            }
          }}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1E1128] mb-1">
                Owner Name
              </label>
              <input
                type="text"
                required
                disabled={!isOwner}
                value={contactDraft.ownerName}
                onChange={(e) =>
                  setContactDraft({...contactDraft, ownerName: e.target.value})
                }
                className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E1128] mb-1">
                Owner Gmail
              </label>
              <input
                type="email"
                required
                disabled={!isOwner}
                value={contactDraft.ownerGmail}
                onChange={(e) =>
                  setContactDraft({...contactDraft, ownerGmail: e.target.value})
                }
                className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E1128] mb-1 flex items-center gap-1">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>WhatsApp Contact Number</span>
              </label>
              <input
                type="tel"
                required
                disabled={!isOwner}
                value={contactDraft.whatsappNumber}
                onChange={(e) =>
                  setContactDraft({...contactDraft, whatsappNumber: e.target.value})
                }
                className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E1128] mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-pink-600" />
                <span>bKash Personal Number</span>
              </label>
              <input
                type="tel"
                required
                disabled={!isOwner}
                value={contactDraft.bkashPersonalNumber}
                onChange={(e) =>
                  setContactDraft({
                    ...contactDraft,
                    bkashPersonalNumber: e.target.value,
                  })
                }
                className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E1128] mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-purple-700" />
                <span>Nagad Personal Number</span>
              </label>
              <input
                type="tel"
                required
                disabled={!isOwner}
                value={contactDraft.nagadPersonalNumber}
                onChange={(e) =>
                  setContactDraft({
                    ...contactDraft,
                    nagadPersonalNumber: e.target.value,
                  })
                }
                className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num disabled:bg-slate-50"
              />
            </div>
          </div>

          {contactStatus && (
            <p
              className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold border ${
                contactStatus.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {contactStatus.text}
            </p>
          )}

          {isOwner && (
            <button
              type="submit"
              disabled={contactSaving}
              className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>
                {contactSaving
                  ? language === 'bn'
                    ? 'সেভ হচ্ছে...'
                    : 'Saving...'
                  : t.savePaymentNumbersBtn}
              </span>
            </button>
          )}
        </form>
      </section>

      {/* 1 & 2. Coin Management & Diamond Management */}
      <section className="rounded-2xl border border-purple-100 bg-white overflow-hidden">
        <div className="p-5 border-b border-purple-100/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#1E1128]">
              {t.coinDiamondMgmtTitle}
            </h2>
            <p className="text-xs text-purple-900/70 mt-0.5">{t.coinDiamondMgmtDesc}</p>
          </div>
          {!canManageBalances && (
            <span className="text-xs font-semibold text-rose-700 flex items-center gap-1 shrink-0">
              <Lock className="w-3.5 h-3.5" />
              {language === 'bn' ? 'অনুমতি নেই' : 'Permission Required'}
            </span>
          )}
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: User Selector + Live Current Balances */}
          <div className="lg:col-span-5 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-purple-700/60 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder={t.searchUsers}
                className="w-full h-11 pl-9 pr-3 rounded-xl border border-purple-200 bg-[#FDFBFE] text-xs sm:text-sm focus:outline-none focus:border-pink-500"
              />
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-purple-100 rounded-xl border border-purple-100 bg-[#FDFBFE]">
              {filteredUsers.map((u) => {
                const isSelected = selectedUser?.id === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setSelectedUserId(u.id);
                      setAdjustFeedback(null);
                      resetIdempotency();
                    }}
                    className={`w-full p-3 text-left transition-colors flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-gradient-to-r from-pink-50 to-purple-50'
                        : 'hover:bg-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1E1128] truncate">
                        {u.name}
                      </p>
                      <p className="text-[11px] font-mono-num text-purple-900/65">
                        {u.id} · {u.handle}
                      </p>
                    </div>
                    <div className="text-right font-mono-num shrink-0 space-y-0.5">
                      <p className="text-xs font-bold text-pink-700 flex items-center justify-end gap-1">
                        <Coins className="w-3 h-3" />
                        {u.coins.toLocaleString()}
                      </p>
                      <p className="text-xs font-bold text-purple-700 flex items-center justify-end gap-1">
                        <Gem className="w-3 h-3" />
                        {u.diamonds.toLocaleString()}
                      </p>
                    </div>
                  </button>
                );
              })}
              {filteredUsers.length === 0 && (
                <p className="p-4 text-center text-xs text-purple-900/60">
                  {language === 'bn' ? 'কোনো ইউজার পাওয়া যায়নি।' : 'No matching users found.'}
                </p>
              )}
            </div>
          </div>

          {/* Right: Action Form */}
          <form onSubmit={handleAdjustSubmit} className="lg:col-span-7 space-y-4">
            {selectedUser && (
              <div className="rounded-2xl border border-purple-100 bg-gradient-to-br from-[#FAF5FD] to-[#FFF6FA] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-purple-900/70">
                    {language === 'bn' ? 'নির্বাচিত ইউজার' : 'Selected User'}
                  </p>
                  <p className="text-sm font-bold text-[#1E1128]">
                    {selectedUser.name}{' '}
                    <span className="font-mono-num text-xs text-purple-800/75">
                      ({selectedUser.id})
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-4 font-mono-num">
                  <div>
                    <p className="text-[11px] text-purple-900/65">{t.currentCoinsLabel}</p>
                    <p className="text-base font-bold text-pink-700 flex items-center gap-1">
                      <Coins className="w-4 h-4" />
                      {selectedUser.coins.toLocaleString()}
                    </p>
                  </div>
                  <div className="h-8 w-px bg-purple-200" />
                  <div>
                    <p className="text-[11px] text-purple-900/65">
                      {t.currentDiamondsLabel}
                    </p>
                    <p className="text-base font-bold text-purple-700 flex items-center gap-1">
                      <Gem className="w-4 h-4" />
                      {selectedUser.diamonds.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Currency & Operation Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!canManageBalances}
                  onClick={() => {
                    setCurrency('coins');
                    resetIdempotency();
                  }}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                    currency === 'coins'
                      ? 'bg-pink-600 text-white border-pink-600'
                      : 'bg-white text-purple-950 border-purple-200 hover:bg-purple-50'
                  }`}
                >
                  <Coins className="w-4 h-4" />
                  <span>{language === 'bn' ? 'কয়েন (Coins)' : 'Coins'}</span>
                </button>
                <button
                  type="button"
                  disabled={!canManageBalances}
                  onClick={() => {
                    setCurrency('diamonds');
                    resetIdempotency();
                  }}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                    currency === 'diamonds'
                      ? 'bg-purple-700 text-white border-purple-700'
                      : 'bg-white text-purple-950 border-purple-200 hover:bg-purple-50'
                  }`}
                >
                  <Gem className="w-4 h-4" />
                  <span>{language === 'bn' ? 'ডায়মন্ড (Diamonds)' : 'Diamonds'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!canManageBalances}
                  onClick={() => {
                    setOperation('add');
                    resetIdempotency();
                  }}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                    operation === 'add'
                      ? 'bg-gradient-to-r from-pink-600 to-purple-700 text-white border-transparent'
                      : 'bg-white text-purple-950 border-purple-200 hover:bg-purple-50'
                  }`}
                >
                  <ArrowUpCircle className="w-4 h-4" />
                  <span>{t.addFreeBtn}</span>
                </button>
                <button
                  type="button"
                  disabled={!canManageBalances}
                  onClick={() => {
                    setOperation('deduct');
                    resetIdempotency();
                  }}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                    operation === 'deduct'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white text-rose-800 border-rose-200 hover:bg-rose-50'
                  }`}
                >
                  <ArrowDownCircle className="w-4 h-4" />
                  <span>{t.deductBtn}</span>
                </button>
              </div>
            </div>

            {/* Custom Amount + Quick Presets */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#1E1128]">
                  {t.customAmountLabel} (
                  {currency === 'coins'
                    ? language === 'bn'
                      ? 'কয়েন'
                      : 'Coins'
                    : language === 'bn'
                      ? 'ডায়মন্ড'
                      : 'Diamonds'}
                  )
                </label>
                <div className="flex items-center gap-1.5">
                  {[100, 500, 1000, 5000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={!canManageBalances}
                      onClick={() => {
                        setCustomAmount(String(preset));
                        resetIdempotency();
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#F8F4FA] border border-purple-200 text-[11px] font-mono-num font-semibold text-purple-950 hover:border-pink-400"
                    >
                      {preset.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                min={1}
                max={10000000}
                step={1}
                required
                disabled={!canManageBalances}
                value={customAmount}
                onChange={(e) => {
                  setCustomAmount(e.target.value);
                  resetIdempotency();
                }}
                placeholder="e.g. 1500"
                className="w-full h-11 px-3.5 rounded-xl border border-purple-200 text-sm font-mono-num focus:outline-none focus:border-pink-500"
              />
            </div>

            {/* Mandatory Reason */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#1E1128]">
                {t.reasonLabel}
              </label>
              <input
                type="text"
                required
                minLength={3}
                disabled={!canManageBalances}
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder={
                  language === 'bn'
                    ? 'উদা: ইভেন্ট বিজয়ী বোনাস / ভুল লেনদেন সমন্বয়...'
                    : 'e.g. Event winner bonus / Policy adjustment...'
                }
                className="w-full h-11 px-3.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:border-pink-500"
              />
            </div>

            {adjustFeedback && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold border ${
                  adjustFeedback.type === 'ok'
                    ? 'bg-purple-50 border-purple-200 text-purple-900'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {adjustFeedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={!canManageBalances || !selectedUser || adjustSubmitting}
              className={`w-full min-h-[46px] rounded-xl text-white text-sm font-semibold transition-opacity disabled:opacity-50 ${
                operation === 'deduct'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-gradient-to-r from-pink-600 to-purple-700'
              }`}
            >
              {adjustSubmitting
                ? language === 'bn'
                  ? 'সার্ভারে যাচাই হচ্ছে...'
                  : 'Verifying on server...'
                : t.applyBalanceBtn}
            </button>
          </form>
        </div>
      </section>

      {/* 3. Coin & Diamond Package Manager */}
      <section className="rounded-2xl border border-purple-100 bg-white overflow-hidden">
        <div className="p-4 border-b border-purple-100/80 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#1E1128]">
              {language === 'bn' ? 'কয়েন ও ডায়মন্ড প্যাকেজ' : 'Coin & Diamond Packages'}
            </h2>
            <p className="text-[11px] text-purple-900/65">
              {language === 'bn'
                ? 'প্যাকেজ তৈরি, এডিট, সক্রিয়/নিষ্ক্রিয় বা ডিলিট করলে সরাসরি স্টোর আপডেট হবে।'
                : 'Create, edit, enable/disable, or delete Coin and Diamond packages synced to the user wallet.'}
            </p>
          </div>
          {canManagePackages && (
            <button
              type="button"
              onClick={() => {
                setPkgError(null);
                setEditingPkg({...EMPTY_PACKAGE});
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.createPackageBtn}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                pkg.enabled
                  ? 'border-purple-100 bg-[#FDFBFE]'
                  : 'border-purple-100 bg-slate-50 opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center shrink-0">
                    {pkg.currency === 'coins' ? (
                      <Coins className="w-5 h-5" />
                    ) : (
                      <Gem className="w-5 h-5 text-purple-700" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#1E1128]">
                      {language === 'bn' ? pkg.nameBn || pkg.nameEn : pkg.nameEn}
                    </p>
                    <p className="text-xs font-mono-num text-purple-900/75">
                      {pkg.quantity.toLocaleString()} + {pkg.bonusQuantity} bonus{' '}
                      {pkg.currency}
                    </p>
                  </div>
                </div>
                <div className="text-right font-mono-num">
                  <p className="text-sm font-bold text-pink-700">৳{pkg.priceBdt}</p>
                  <p className="text-[11px] text-purple-900/65">${pkg.priceUsd.toFixed(2)}</p>
                </div>
              </div>

              {canManagePackages && (
                <div className="pt-2 border-t border-purple-100 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPkgError(null);
                      setEditingPkg({...pkg});
                    }}
                    className="min-h-[36px] px-3 rounded-lg border border-purple-200 text-xs font-semibold text-purple-950 flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{language === 'bn' ? 'এডিট' : 'Edit'}</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onTogglePackage(pkg.id)}
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold ${
                        pkg.enabled
                          ? 'bg-purple-100 text-purple-950'
                          : 'bg-pink-600 text-white'
                      }`}
                    >
                      {pkg.enabled
                        ? language === 'bn'
                          ? 'নিষ্ক্রিয়'
                          : 'Disable'
                        : language === 'bn'
                          ? 'সক্রিয়'
                          : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(pkg)}
                      className="min-h-[36px] px-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-1 hover:bg-rose-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t.deletePackageBtn}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 4. Complete Transaction History */}
      <section className="rounded-2xl border border-purple-100 bg-white overflow-hidden">
        <div className="p-4 border-b border-purple-100/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#1E1128]">
              {t.txHistoryTitle}
            </h2>
            {!isOwner && (
              <span className="text-[11px] text-purple-800/70 flex items-center gap-1 mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Refunds: {t.ownerOnlyTag}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                ['all', language === 'bn' ? 'সকল' : 'All'],
                ['coins', language === 'bn' ? 'কয়েন' : 'Coins'],
                ['diamonds', language === 'bn' ? 'ডায়মন্ড' : 'Diamonds'],
                ['admin', language === 'bn' ? 'অ্যাডমিন অ্যাকশন' : 'Admin Actions'],
                ['purchases', language === 'bn' ? 'ক্রয়' : 'Purchases'],
                ['refunds', language === 'bn' ? 'রিফান্ড' : 'Refunds'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTxFilter(key)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  txFilter === key
                    ? 'bg-gradient-to-r from-pink-600 to-purple-700 text-white'
                    : 'bg-[#F8F4FA] text-purple-950/75 hover:bg-purple-100/70'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-purple-100/80">
          {filteredTransactions.map((tx) => {
            const isCredit = tx.deltaAmount >= 0;
            return (
              <div
                key={tx.id}
                className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs sm:text-sm font-bold text-[#1E1128]">
                      {tx.userName}
                    </span>
                    <span className="font-mono-num text-xs font-semibold text-purple-800/80">
                      ({tx.userId})
                    </span>
                    <span
                      className={`font-mono-num text-xs sm:text-sm font-bold ${
                        isCredit ? 'text-pink-700' : 'text-rose-700'
                      }`}
                    >
                      {isCredit ? '+' : ''}
                      {tx.deltaAmount.toLocaleString()} {tx.currency}
                    </span>
                    <span className="text-[11px] font-mono-num text-purple-900/65">
                      → Bal: {tx.balanceAfter.toLocaleString()}
                    </span>
                  </div>

                  <p className="text-xs text-[#2A1838]">
                    <span className="font-semibold">
                      {language === 'bn' ? 'কারণ:' : 'Reason:'}
                    </span>{' '}
                    {tx.reason}
                  </p>

                  <p className="text-[11px] text-purple-900/70 font-mono-num">
                    {tx.createdAt} ·{' '}
                    <span className="font-sans font-semibold text-purple-950">
                      {language === 'bn' ? 'অ্যাডমিন/উৎস:' : 'By:'} {tx.performedByName} (
                      {tx.performedByRole})
                    </span>{' '}
                    · {tx.referenceCode}
                    {tx.amountBdt > 0 ? ` · ৳${tx.amountBdt} ($${tx.amountUsd.toFixed(2)})` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-xs font-semibold flex items-center gap-1 ${
                      tx.status === 'refunded' ? 'text-rose-700' : 'text-purple-700'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{tx.status}</span>
                  </span>

                  {isOwner &&
                    tx.kind === 'package_purchase' &&
                    tx.status !== 'refunded' && (
                      <button
                        type="button"
                        onClick={() => setRefundTarget(tx)}
                        className="min-h-[38px] px-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-1 hover:bg-rose-100"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{t.refundBtn}</span>
                      </button>
                    )}
                </div>
              </div>
            );
          })}
          {filteredTransactions.length === 0 && (
            <p className="p-6 text-center text-xs text-purple-900/60">
              {language === 'bn'
                ? 'এই ফিল্টারে কোনো লেনদেন পাওয়া যায়নি।'
                : 'No transactions match this filter.'}
            </p>
          )}
        </div>
      </section>

      {/* bKash & Nagad Server Gateway Readiness */}
      <section className="rounded-2xl border border-purple-100 bg-white p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#1E1128]">
              {language === 'bn'
                ? 'পেমেন্ট গেটওয়ে ও সার্ভার ভেরিফিকেশন (bKash · Nagad)'
                : 'Payment Gateways & Server Callback Verification'}
            </h2>
            <p className="text-xs text-purple-900/70 mt-0.5">
              {language === 'bn'
                ? 'ক্লায়েন্ট ব্যালেন্স পরিবর্তন সম্পূর্ণ বন্ধ। সমস্ত ক্রয় ও অ্যাডমিন সমন্বয় সার্ভারে যাচাই হয়।'
                : 'Client-side balance manipulation is blocked. All purchases, adjustments, and callbacks verify on Express server routes.'}
            </p>
          </div>
          <span className="text-xs font-semibold text-pink-700">
            {gatewayHealth.mode === 'demo_preview' ? 'DEMO GATEWAY MODE' : 'LIVE SECRETS READY'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-purple-100 bg-[#FAF6FD] p-3.5 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#1E1128]">bKash Checkout & Webhook</span>
              <span
                className={`font-semibold ${
                  gatewayHealth.bkashConfigured ? 'text-purple-700' : 'text-pink-700'
                }`}
              >
                {gatewayHealth.bkashConfigured ? 'Configured' : 'Demo Preview'}
              </span>
            </div>
            <p className="font-mono-num text-[11px] text-purple-900/70">
              POST /api/payments/bkash/callback
            </p>
          </div>

          <div className="rounded-xl border border-purple-100 bg-[#FAF6FD] p-3.5 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#1E1128]">Nagad Merchant & Webhook</span>
              <span
                className={`font-semibold ${
                  gatewayHealth.nagadConfigured ? 'text-purple-700' : 'text-pink-700'
                }`}
              >
                {gatewayHealth.nagadConfigured ? 'Configured' : 'Demo Preview'}
              </span>
            </div>
            <p className="font-mono-num text-[11px] text-purple-900/70">
              POST /api/payments/nagad/callback
            </p>
          </div>
        </div>
      </section>

      {/* Edit / Create Package Modal */}
      <BottomSheet
        open={editingPkg !== null}
        onClose={() => setEditingPkg(null)}
        title={
          editingPkg?.id
            ? language === 'bn'
              ? 'প্যাকেজ এডিট করুন'
              : 'Edit Currency Package'
            : t.createPackageBtn
        }
      >
        {editingPkg && (
          <form onSubmit={handleSavePkg} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Currency</label>
                <select
                  value={editingPkg.currency}
                  onChange={(e) =>
                    setEditingPkg({
                      ...editingPkg,
                      currency: e.target.value as 'coins' | 'diamonds',
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 bg-white text-sm"
                >
                  <option value="coins">Coins</option>
                  <option value="diamonds">Diamonds</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Name (EN)</label>
                <input
                  type="text"
                  required
                  value={editingPkg.nameEn}
                  onChange={(e) =>
                    setEditingPkg({...editingPkg, nameEn: e.target.value})
                  }
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Name (BN)</label>
              <input
                type="text"
                value={editingPkg.nameBn}
                onChange={(e) =>
                  setEditingPkg({...editingPkg, nameBn: e.target.value})
                }
                className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Quantity</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={editingPkg.quantity}
                  onChange={(e) =>
                    setEditingPkg({...editingPkg, quantity: Number(e.target.value)})
                  }
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Bonus</label>
                <input
                  type="number"
                  min={0}
                  value={editingPkg.bonusQuantity}
                  onChange={(e) =>
                    setEditingPkg({
                      ...editingPkg,
                      bonusQuantity: Number(e.target.value),
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Price (BDT ৳)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={editingPkg.priceBdt}
                  onChange={(e) =>
                    setEditingPkg({...editingPkg, priceBdt: Number(e.target.value)})
                  }
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Price (USD $)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0.5}
                  required
                  value={editingPkg.priceUsd}
                  onChange={(e) =>
                    setEditingPkg({...editingPkg, priceUsd: Number(e.target.value)})
                  }
                  className="w-full h-11 px-3 rounded-xl border border-purple-200 text-sm font-mono-num"
                />
              </div>
            </div>

            {pkgError && (
              <p className="text-xs font-semibold text-rose-700">{pkgError}</p>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-sm font-semibold"
            >
              {language === 'bn' ? 'প্যাকেজ সংরক্ষণ করুন' : 'Save Package'}
            </button>
          </form>
        )}
      </BottomSheet>

      {/* Delete Package Confirmation */}
      <AdminConfirmDialog
        open={deleteTarget !== null}
        language={language}
        title={language === 'bn' ? 'প্যাকেজ ডিলিট নিশ্চিত করুন' : 'Delete Currency Package'}
        description={
          deleteTarget
            ? `Permanently remove "${deleteTarget.nameEn}" (${deleteTarget.quantity} ${deleteTarget.currency}) from store packages.`
            : ''
        }
        onClose={() => setDeleteTarget(null)}
        onConfirm={async (reason) => {
          if (!deleteTarget) return;
          await onDeletePackage(deleteTarget.id, reason);
          setDeleteTarget(null);
        }}
      />

      {/* Owner-Only Refund Confirmation */}
      <AdminConfirmDialog
        open={refundTarget !== null}
        language={language}
        title={language === 'bn' ? 'পেমেন্ট রিফান্ড নিশ্চিত করুন' : 'Confirm Transaction Refund'}
        description={
          refundTarget
            ? `Refunding ${refundTarget.referenceCode} (${refundTarget.userName}) reverses ${refundTarget.quantity} ${refundTarget.currency} and logs a refund record.`
            : ''
        }
        onClose={() => setRefundTarget(null)}
        onConfirm={async (reason) => {
          if (!refundTarget) return;
          await onRefundTransaction(refundTarget.id, reason);
          setRefundTarget(null);
        }}
      />

      {/* Owner-Only Manual Payment Approve / Reject Confirmation */}
      <AdminConfirmDialog
        open={reviewDialog !== null}
        language={language}
        title={
          reviewDialog?.decision === 'approve'
            ? language === 'bn'
              ? 'পেমেন্ট যাচাই ও কয়েন যোগ নিশ্চিত করুন'
              : 'Approve Payment & Credit Wallet'
            : language === 'bn'
              ? 'পেমেন্ট বাতিল নিশ্চিত করুন'
              : 'Reject Payment Request'
        }
        description={
          reviewDialog
            ? reviewDialog.decision === 'approve'
              ? `Verify ${reviewDialog.req.method.toUpperCase()} TrxID ${reviewDialog.req.transactionId} (৳${reviewDialog.req.amountBdt}) from ${reviewDialog.req.senderNumber} and credit +${reviewDialog.req.quantity} ${reviewDialog.req.currency} to ${reviewDialog.req.userName} (${reviewDialog.req.userId}).`
              : `Reject TrxID ${reviewDialog.req.transactionId} from ${reviewDialog.req.userName} (${reviewDialog.req.userId}). No coins will be added.`
            : ''
        }
        onClose={() => setReviewDialog(null)}
        onConfirm={async (reason) => {
          if (!reviewDialog) return;
          await onReviewManualPayment(
            reviewDialog.req.id,
            reviewDialog.decision,
            reason
          );
          setReviewDialog(null);
        }}
      />
    </div>
  );
};
