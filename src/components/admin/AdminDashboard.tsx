import React, {useEffect, useState} from 'react';
import {
  ArrowLeft,
  BarChart3,
  Coins,
  Crown,
  Globe,
  LogOut,
  Radio,
  Shield,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react';
import type {Language} from '../../types/app.ts';
import type {
  AdminDashboardBundle,
  AdminPermission,
  AdminSessionInfo,
} from '../../types/admin.ts';
import {ADMIN_TRANSLATIONS} from '../../i18n/adminTranslations.ts';
import {adminApi} from '../../services/adminApi.ts';
import {DemoNoticeBanner} from '../ui/DemoNoticeBanner.tsx';
import {AdminUsersSection} from './sections/AdminUsersSection.tsx';
import {AdminFinanceSection} from './sections/AdminFinanceSection.tsx';
import {AdminRewardsSection} from './sections/AdminRewardsSection.tsx';
import {AdminRoomsSection} from './sections/AdminRoomsSection.tsx';
import {
  AdminAppSection,
  AdminSecuritySection,
  AdminTeamSection,
} from './sections/AdminTeamAndAppSection.tsx';

type AdminTab =
  | 'overview'
  | 'users'
  | 'finance'
  | 'rewards'
  | 'rooms'
  | 'team'
  | 'app'
  | 'security';

interface AdminDashboardProps {
  language: Language;
  onToggleLanguage: (lang: Language) => void;
  token: string;
  session: AdminSessionInfo;
  onBackToApp: () => void;
  onLogout: () => void;
  onDataMutated: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  language,
  onToggleLanguage,
  token,
  session,
  onBackToApp,
  onLogout,
  onDataMutated,
}) => {
  const t = ADMIN_TRANSLATIONS[language];
  const [tab, setTab] = useState<AdminTab>('overview');
  const [bundle, setBundle] = useState<AdminDashboardBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const isOwner = session.role === 'owner';
  const hasPerm = (p: AdminPermission) =>
    isOwner || session.permissions.includes(p);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2500);
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminApi
      .getDashboard(token)
      .then((res) => {
        if (!active) return;
        setBundle(res);
      })
      .catch((err: Error) => {
        if (!active) return;
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const applyUpdate = (next: AdminDashboardBundle, msg: string) => {
    setBundle(next);
    onDataMutated();
    notify(msg);
  };

  const navTabs: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{className?: string}>;
  }> = [
    {id: 'overview', label: t.tabOverview, icon: BarChart3},
    {id: 'users', label: t.tabUsers, icon: Users},
    {id: 'finance', label: t.tabFinance, icon: Coins},
    {id: 'rewards', label: t.tabRewards, icon: Crown},
    {id: 'rooms', label: t.tabRooms, icon: Radio},
    {id: 'team', label: t.tabTeam, icon: UserCog},
    {id: 'app', label: t.tabApp, icon: Globe},
    {id: 'security', label: t.tabSecurity, icon: Shield},
  ];

  return (
    <div className="min-h-screen bg-[#FDFBFE] text-[#1E1128] flex flex-col">
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-purple-100 px-4 lg:px-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[40px] px-2.5 -ml-1 rounded-xl text-xs font-semibold text-purple-950 hover:bg-purple-50 flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">{t.backToApp}</span>
          </button>
          <div className="h-5 w-px bg-purple-100 hidden sm:block" />
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-5 h-5 text-pink-600 shrink-0" />
            <span className="font-display font-bold text-sm sm:text-base truncate">
              {t.portalTitle}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden md:inline text-xs font-semibold text-purple-900/80">
            {session.displayName} ({session.role.toUpperCase()})
          </span>
          <button
            type="button"
            onClick={() => onToggleLanguage(language === 'en' ? 'bn' : 'en')}
            className="min-h-[38px] px-3 rounded-xl border border-purple-200 bg-[#F8F4FA] text-xs font-semibold text-purple-950"
          >
            {language === 'en' ? 'বাংলা' : 'EN'}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[38px] px-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.signOut}</span>
          </button>
        </div>
      </header>

      {/* Mobile Scrollable Tab Strip */}
      <div className="lg:hidden sticky top-14 z-20 bg-white/95 backdrop-blur-md border-b border-purple-100 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {navTabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-gradient-to-r from-pink-600 to-purple-700 text-white'
                  : 'bg-[#F8F4FA] text-purple-950/80'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Layout */}
      <div className="flex-1 w-full max-w-7xl mx-auto flex">
        <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col border-r border-purple-100 bg-white/70 px-4 py-6 sticky top-14 h-[calc(100vh-3.5rem)] space-y-1.5">
          {navTabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-gradient-to-r from-pink-600 to-purple-700 text-white shadow-sm'
                    : 'text-purple-950/80 hover:bg-[#F8F4FA]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-5">
          <DemoNoticeBanner
            title={
              bundle?.gatewayHealth.mode === 'hybrid_ready'
                ? 'Admin Live Server Active'
                : 'Demo Data & Gateway Preview Mode'
            }
            body={t.demoBanner}
            compact
          />

          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800">
              {error}
            </div>
          )}

          {loading || !bundle ? (
            <div className="py-12 text-center text-sm text-purple-900/65">
              {language === 'bn' ? 'অ্যাডমিন ডাটা লোড হচ্ছে...' : 'Loading admin dashboard...'}
            </div>
          ) : (
            <>
              {tab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {[
                      {
                        label: t.totalCoinsLabel,
                        val: bundle.analytics.coinsInCirculation.toLocaleString(),
                        sub: `${bundle.analytics.totalUsers} ${language === 'bn' ? 'জন ইউজার' : 'users'}`,
                      },
                      {
                        label: t.totalDiamondsLabel,
                        val: bundle.analytics.diamondsInCirculation.toLocaleString(),
                        sub: `${bundle.analytics.activeUsers} ${language === 'bn' ? 'সক্রিয় অ্যাকাউন্ট' : 'active accounts'}`,
                      },
                      {
                        label: t.totalPackagesLabel,
                        val: bundle.analytics.totalPackages,
                        sub: `${bundle.analytics.activePackages} ${language === 'bn' ? 'টি সক্রিয়' : 'enabled'}`,
                      },
                      {
                        label: t.totalSalesLabel,
                        val: `৳${bundle.analytics.totalDemoRevenueBdt.toLocaleString()}`,
                        sub: `$${bundle.analytics.totalDemoRevenueUsd.toFixed(2)} USD · ${bundle.analytics.verifiedSalesCount} orders`,
                      },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="rounded-2xl border border-purple-100 bg-white p-4 space-y-1"
                      >
                        <p className="text-xs text-purple-900/70">{card.label}</p>
                        <p className="font-mono-num text-2xl font-bold text-[#1E1128]">
                          {card.val}
                        </p>
                        <p className="text-[11px] text-purple-900/60">{card.sub}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-purple-100 bg-white p-5 space-y-2">
                      <h2 className="font-display text-sm font-bold text-[#1E1128]">
                        {language === 'bn' ? 'কমিউনিটি ও মডারেশন' : 'Community & Moderation'}
                      </h2>
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span>{language === 'bn' ? 'লাইভ ভয়েস রুম' : 'Live Voice Rooms'}</span>
                        <span className="font-mono-num font-bold text-pink-700">
                          {bundle.analytics.liveRoomsCount}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span>{language === 'bn' ? 'পেন্ডিং অভিযোগ ও রুম রিপোর্ট' : 'Pending Complaints & Room Reports'}</span>
                        <span className="font-mono-num font-bold text-purple-700">
                          {bundle.analytics.pendingComplaints + bundle.analytics.pendingRoomReports}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span>{language === 'bn' ? 'অপেক্ষমাণ পেমেন্ট যাচাই (TrxID)' : 'Pending bKash/Nagad Verifications'}</span>
                        <span className="font-mono-num font-bold text-amber-700">
                          {bundle.analytics.pendingPaymentRequestsCount}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span>{language === 'bn' ? 'প্রক্রিয়াকৃত রিফান্ড' : 'Refunds Processed'}</span>
                        <span className="font-mono-num font-bold text-rose-700">
                          {bundle.analytics.refundedCount}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-purple-100 bg-white p-5 space-y-2">
                      <h2 className="font-display text-sm font-bold text-[#1E1128]">
                        {language === 'bn' ? 'আপনার সেশন ও অনুমতি' : 'Your Admin Session'}
                      </h2>
                      <p className="text-xs text-purple-900/75">
                        Role: <span className="font-bold text-pink-700">{session.role}</span> ·{' '}
                        {isOwner
                          ? 'Full Owner Access'
                          : `${session.permissions.length} assigned permissions`}
                      </p>
                      <p className="text-[11px] text-purple-900/60">
                        All balance edits, package changes, and moderations are verified on the Express backend and logged in the audit trail.
                      </p>
                    </div>
                  </div>

                  {/* Latest Transactions */}
                  <section className="rounded-2xl border border-purple-100 bg-white overflow-hidden">
                    <div className="p-4 border-b border-purple-100/80 flex items-center justify-between gap-2">
                      <h2 className="font-display text-sm font-bold text-[#1E1128]">
                        {t.latestTransactionsTitle}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setTab('finance')}
                        className="text-xs font-semibold text-pink-700 hover:underline"
                      >
                        {language === 'bn' ? 'সব দেখুন ও ব্যালেন্স ম্যানেজ করুন →' : 'Manage Coins & View All →'}
                      </button>
                    </div>
                    <div className="divide-y divide-purple-100/80">
                      {bundle.transactions.slice(0, 6).map((tx) => {
                        const isCredit = tx.deltaAmount >= 0;
                        return (
                          <div
                            key={tx.id}
                            className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#1E1128] truncate">
                                {tx.userName} ({tx.userId}) ·{' '}
                                <span
                                  className={`font-mono-num ${
                                    isCredit ? 'text-pink-700' : 'text-rose-700'
                                  }`}
                                >
                                  {isCredit ? '+' : ''}
                                  {tx.deltaAmount.toLocaleString()} {tx.currency}
                                </span>
                              </p>
                              <p className="text-[11px] text-purple-900/70 truncate">
                                {tx.reason}
                              </p>
                            </div>
                            <div className="text-[11px] font-mono-num text-purple-900/65 shrink-0 sm:text-right">
                              <p>{tx.createdAt}</p>
                              <p className="font-sans">{tx.performedByName}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </div>
              )}

              {tab === 'users' && (
                <AdminUsersSection
                  language={language}
                  users={bundle.users}
                  complaints={bundle.complaints}
                  canManageUsers={hasPerm('manage_users')}
                  onModerateUser={async (userId, action, reason, suspendHours) => {
                    const next = await adminApi.moderateUser(token, userId, {
                      action,
                      reason,
                      suspendHours,
                    });
                    applyUpdate(next, `User ${action} completed`);
                  }}
                  onResolveComplaint={async (id, decision, note) => {
                    const next = await adminApi.resolveComplaint(token, id, {
                      decision,
                      note,
                    });
                    applyUpdate(next, 'Complaint updated');
                  }}
                />
              )}

              {tab === 'finance' && (
                <AdminFinanceSection
                  language={language}
                  isOwner={isOwner}
                  canManageBalances={hasPerm('manage_balances')}
                  canManagePackages={hasPerm('manage_packages')}
                  users={bundle.users}
                  analytics={bundle.analytics}
                  packages={bundle.packages}
                  transactions={bundle.transactions}
                  manualPaymentRequests={bundle.manualPaymentRequests}
                  paymentContactConfig={bundle.paymentContactConfig}
                  gatewayHealth={bundle.gatewayHealth}
                  onAdjustBalance={async (payload) => {
                    const next = await adminApi.adjustUserBalance(
                      token,
                      payload.userId,
                      {
                        currency: payload.currency,
                        operation: payload.operation,
                        amount: payload.amount,
                        reason: payload.reason,
                        idempotencyKey: payload.idempotencyKey,
                      }
                    );
                    applyUpdate(next, 'User balance verified & updated');
                  }}
                  onReviewManualPayment={async (requestId, decision, note) => {
                    const next = await adminApi.reviewManualPaymentRequest(
                      token,
                      requestId,
                      decision,
                      note
                    );
                    applyUpdate(
                      next,
                      decision === 'approve'
                        ? 'Payment approved & coins added'
                        : 'Payment request rejected'
                    );
                  }}
                  onUpdatePaymentContactConfig={async (config) => {
                    const next = await adminApi.updatePaymentContactConfig(
                      token,
                      config
                    );
                    applyUpdate(next, 'Payment & contact numbers updated');
                  }}
                  onSavePackage={async (pkg) => {
                    const next = await adminApi.upsertPackage(token, pkg);
                    applyUpdate(next, 'Package saved');
                  }}
                  onTogglePackage={async (pkgId) => {
                    const next = await adminApi.togglePackage(token, pkgId);
                    applyUpdate(next, 'Package status updated');
                  }}
                  onDeletePackage={async (pkgId, reason) => {
                    const next = await adminApi.deletePackage(token, pkgId, reason);
                    applyUpdate(next, 'Package deleted');
                  }}
                  onRefundTransaction={async (txId, reason) => {
                    const next = await adminApi.refundTransaction(token, txId, reason);
                    applyUpdate(next, 'Refund processed & audited');
                  }}
                />
              )}

              {tab === 'rewards' && (
                <AdminRewardsSection
                  language={language}
                  isOwner={isOwner}
                  canManageMemberships={hasPerm('manage_memberships')}
                  canManageRewards={hasPerm('manage_vip_rewards')}
                  vipPlans={bundle.vipPlans}
                  svipLevelBenefits={bundle.svipLevelBenefits}
                  membershipTransactions={bundle.membershipTransactions}
                  users={bundle.users}
                  gifts={bundle.gifts}
                  storeItems={bundle.storeItems}
                  onUpsertVipPlan={async (plan) => {
                    const next = await adminApi.upsertVipPlan(token, plan);
                    applyUpdate(next, 'VIP / SVIP package saved');
                  }}
                  onDeleteVipPlan={async (planId, reason) => {
                    const next = await adminApi.deleteVipPlan(token, planId, reason);
                    applyUpdate(next, 'VIP / SVIP package deleted');
                  }}
                  onUpsertMembershipBenefit={async (payload) => {
                    const next = await adminApi.upsertMembershipBenefit(token, payload);
                    applyUpdate(next, 'Membership benefit saved');
                  }}
                  onToggleMembershipBenefit={async (payload) => {
                    const next = await adminApi.toggleMembershipBenefit(token, payload);
                    applyUpdate(next, 'Membership benefit toggled');
                  }}
                  onManageUserMembership={async (userId, payload) => {
                    const next = await adminApi.manageUserMembership(token, userId, payload);
                    applyUpdate(next, 'Member membership updated & audited');
                  }}
                  onUpdateUserRewards={async (userId, payload) => {
                    const next = await adminApi.updateUserRewards(token, userId, payload);
                    applyUpdate(next, 'User level & rewards saved');
                  }}
                  onSaveGift={async (gift) => {
                    const next = await adminApi.upsertGift(token, gift);
                    applyUpdate(next, 'Gift saved');
                  }}
                  onSaveStoreItem={async (item) => {
                    const next = await adminApi.upsertStoreItem(token, item);
                    applyUpdate(next, 'Store item saved');
                  }}
                />
              )}

              {tab === 'rooms' && (
                <AdminRoomsSection
                  language={language}
                  canManageRooms={hasPerm('manage_rooms')}
                  rooms={bundle.rooms}
                  roomReports={bundle.roomReports}
                  onKickSpeaker={async (roomId, userId, reason) => {
                    const next = await adminApi.kickRoomSpeaker(
                      token,
                      roomId,
                      userId,
                      reason
                    );
                    applyUpdate(next, 'Speaker removed from room');
                  }}
                  onModerateRoom={async (roomId, action, reason) => {
                    const next = await adminApi.moderateRoom(
                      token,
                      roomId,
                      action,
                      reason
                    );
                    applyUpdate(next, 'Room action applied');
                  }}
                  onResolveRoomReport={async (reportId, status) => {
                    const next = await adminApi.resolveRoomReport(
                      token,
                      reportId,
                      status
                    );
                    applyUpdate(next, 'Room report resolved');
                  }}
                />
              )}

              {tab === 'team' && (
                <AdminTeamSection
                  language={language}
                  isOwner={isOwner}
                  staff={bundle.staff}
                  onCreateStaff={async (payload) => {
                    const next = await adminApi.createStaff(token, payload);
                    applyUpdate(next, 'Staff account created');
                  }}
                  onUpdateStaff={async (staffId, perms, active) => {
                    const next = await adminApi.updateStaffPermissions(
                      token,
                      staffId,
                      perms,
                      active
                    );
                    applyUpdate(next, 'Staff permissions updated');
                  }}
                />
              )}

              {tab === 'app' && (
                <AdminAppSection
                  language={language}
                  isOwner={isOwner}
                  canManageAnnouncements={hasPerm('manage_announcements')}
                  announcements={bundle.announcements}
                  appConfig={bundle.appConfig}
                  onCreateAnnouncement={async (ann) => {
                    const next = await adminApi.createAnnouncement(token, ann);
                    applyUpdate(next, 'Announcement published');
                  }}
                  onToggleAnnouncement={async (annId) => {
                    const next = await adminApi.toggleAnnouncement(token, annId);
                    applyUpdate(next, 'Announcement updated');
                  }}
                  onUpdateConfig={async (cfg) => {
                    const next = await adminApi.updateAppConfig(token, cfg);
                    applyUpdate(next, 'App settings updated');
                  }}
                />
              )}

              {tab === 'security' && (
                <AdminSecuritySection
                  language={language}
                  auditLogs={bundle.auditLogs}
                />
              )}
            </>
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-[#1E1128] text-white text-xs font-semibold shadow-xl border border-pink-400/30"
        >
          {toast}
        </div>
      )}
    </div>
  );
};
