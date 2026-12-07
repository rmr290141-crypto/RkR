import type {
  AdminDashboardBundle,
  AdminPermission,
  AdminRole,
  AdminSessionInfo,
  AdminTransactionRecord,
  AdminVipPlan,
  AppAnnouncement,
  AppPlatformConfig,
  CurrencyPackage,
  ManualPaymentRequest,
  MembershipBenefit,
  MembershipLevelKey,
  MembershipTransactionRecord,
  PaymentContactConfig,
  PublicBootstrapData,
  PublicUserMembershipInfo,
  RoomReportRecord,
} from '../types/admin.ts';
import type {StoreItem, VirtualGift, VipTier} from '../types/app.ts';

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, {...options, headers});
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`
    );
  }
  return data as T;
}

export const adminApi = {
  getPublicBootstrap() {
    return requestJson<PublicBootstrapData>('/api/public/bootstrap');
  },

  verifyDemoPurchase(payload: {
    userId: string;
    userName: string;
    packageId: string;
    gateway: 'bkash_demo' | 'nagad_demo' | 'card_demo';
    idempotencyKey?: string;
  }) {
    return requestJson<{
      verified: boolean;
      isDemo: boolean;
      transaction: AdminTransactionRecord;
    }>('/api/payments/verify-demo', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  submitManualPaymentRequest(payload: {
    userId: string;
    userName: string;
    packageId: string;
    method: 'bkash' | 'nagad';
    senderNumber: string;
    transactionId: string;
  }) {
    return requestJson<{
      ok: boolean;
      pendingApproval: boolean;
      request: ManualPaymentRequest;
    }>('/api/payments/manual-request', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  purchaseMembership(payload: {
    userId: string;
    userName: string;
    packageId: string;
    idempotencyKey?: string;
  }) {
    return requestJson<{
      ok: boolean;
      membership: PublicUserMembershipInfo;
      coinsAfter: number;
      transaction: MembershipTransactionRecord;
    }>('/api/memberships/purchase', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  playGameRound(payload: {
    userId: string;
    userName: string;
    gameId: string;
    entryCoins: number;
    choice?: string;
  }) {
    return requestJson<{
      ok: boolean;
      gameId: string;
      roundNumber: number;
      won: boolean;
      entryCoins: number;
      rewardCoins: number;
      netDelta: number;
      xpEarned: number;
      coinsAfter: number;
      outcomeEn: string;
      outcomeBn: string;
    }>('/api/games/play', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getAuthStatus() {
    return requestJson<{
      ownerConfigured: boolean;
      envPasscodeActive: boolean;
      gatewayMode: 'demo_preview' | 'hybrid_ready';
    }>('/api/admin/auth/status');
  },

  bootstrapOwner(password: string) {
    return requestJson<{token: string; session: AdminSessionInfo}>(
      '/api/admin/auth/bootstrap-owner',
      {
        method: 'POST',
        body: JSON.stringify({password}),
      }
    );
  },

  loginOwner(passcode: string) {
    return requestJson<{token: string; session: AdminSessionInfo}>(
      '/api/admin/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({mode: 'owner', passcode}),
      }
    );
  },

  loginStaff(username: string, password: string) {
    return requestJson<{token: string; session: AdminSessionInfo}>(
      '/api/admin/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({mode: 'staff', username, password}),
      }
    );
  },

  logout(token: string) {
    return requestJson<{ok: boolean}>(
      '/api/admin/auth/logout',
      {method: 'POST'},
      token
    );
  },

  getDashboard(token: string) {
    return requestJson<AdminDashboardBundle>('/api/admin/dashboard', {}, token);
  },

  moderateUser(
    token: string,
    userId: string,
    payload: {action: 'suspend' | 'ban' | 'restore'; reason: string; suspendHours?: number}
  ) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/users/${encodeURIComponent(userId)}/moderate`,
      {method: 'POST', body: JSON.stringify(payload)},
      token
    );
  },

  resolveComplaint(
    token: string,
    complaintId: string,
    payload: {decision: 'action_taken' | 'dismissed'; note: string}
  ) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/complaints/${encodeURIComponent(complaintId)}/resolve`,
      {method: 'POST', body: JSON.stringify(payload)},
      token
    );
  },

  adjustUserBalance(
    token: string,
    userId: string,
    payload: {
      currency: 'coins' | 'diamonds';
      operation: 'add' | 'deduct';
      amount: number;
      reason: string;
      idempotencyKey: string;
    }
  ) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/users/${encodeURIComponent(userId)}/balance`,
      {method: 'POST', body: JSON.stringify(payload)},
      token
    );
  },

  upsertPackage(token: string, pkg: CurrencyPackage) {
    return requestJson<AdminDashboardBundle>(
      '/api/admin/packages',
      {method: 'POST', body: JSON.stringify(pkg)},
      token
    );
  },

  togglePackage(token: string, packageId: string) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/packages/${encodeURIComponent(packageId)}/toggle`,
      {method: 'POST'},
      token
    );
  },

  deletePackage(token: string, packageId: string, reason: string) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/packages/${encodeURIComponent(packageId)}`,
      {method: 'DELETE', body: JSON.stringify({reason})},
      token
    );
  },

  reviewManualPaymentRequest(
    token: string,
    requestId: string,
    decision: 'approve' | 'reject',
    note: string
  ) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/payment-requests/${encodeURIComponent(requestId)}/review`,
      {method: 'POST', body: JSON.stringify({decision, note})},
      token
    );
  },

  updatePaymentContactConfig(token: string, config: PaymentContactConfig) {
    return requestJson<AdminDashboardBundle>(
      '/api/admin/payment-contact-config',
      {method: 'PATCH', body: JSON.stringify(config)},
      token
    );
  },

  refundTransaction(token: string, txId: string, reason: string) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/transactions/${encodeURIComponent(txId)}/refund`,
      {method: 'POST', body: JSON.stringify({reason})},
      token
    );
  },

  updateVipPlan(token: string, plan: AdminVipPlan) {
    return requestJson<AdminDashboardBundle>(
      '/api/admin/vip-plans',
      {method: 'POST', body: JSON.stringify(plan)},
      token
    );
  },

  upsertVipPlan(token: string, plan: Partial<AdminVipPlan>) {
    return requestJson<AdminDashboardBundle>(
      '/api/admin/vip-plans',
      {method: 'POST', body: JSON.stringify(plan)},
      token
    );
  },

  deleteVipPlan(token: string, planId: string, reason: string) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/vip-plans/${encodeURIComponent(planId)}`,
      {method: 'DELETE', body: JSON.stringify({reason})},
      token
    );
  },

  upsertMembershipBenefit(
    token: string,
    payload: {
      scope: 'level' | 'plan';
      targetId: string;
      benefit: Partial<MembershipBenefit>;
    }
  ) {
    return requestJson<AdminDashboardBundle>(
      '/api/admin/membership-benefits',
      {method: 'POST', body: JSON.stringify(payload)},
      token
    );
  },

  toggleMembershipBenefit(
    token: string,
    payload: {
      scope: 'level' | 'plan';
      targetId: string;
      benefitId: string;
      enabled?: boolean;
    }
  ) {
    return requestJson<AdminDashboardBundle>(
      '/api/admin/membership-benefits/toggle',
      {method: 'POST', body: JSON.stringify(payload)},
      token
    );
  },

  manageUserMembership(
    token: string,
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
  ) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/users/${encodeURIComponent(userId)}/membership`,
      {method: 'POST', body: JSON.stringify(payload)},
      token
    );
  },

  updateUserRewards(
    token: string,
    userId: string,
    payload: {
      level: number;
      xp: number;
      vipTier: VipTier;
      grantBadgeId?: string;
      revokeBadgeId?: string;
    }
  ) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/users/${encodeURIComponent(userId)}/rewards`,
      {method: 'POST', body: JSON.stringify(payload)},
      token
    );
  },

  upsertGift(token: string, gift: VirtualGift) {
    return requestJson<AdminDashboardBundle>(
      '/api/admin/gifts',
      {method: 'POST', body: JSON.stringify(gift)},
      token
    );
  },

  upsertStoreItem(token: string, item: StoreItem) {
    return requestJson<AdminDashboardBundle>(
      '/api/admin/store-items',
      {method: 'POST', body: JSON.stringify(item)},
      token
    );
  },

  kickRoomSpeaker(token: string, roomId: string, userId: string, reason: string) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/rooms/${encodeURIComponent(roomId)}/kick`,
      {method: 'POST', body: JSON.stringify({userId, reason})},
      token
    );
  },

  moderateRoom(
    token: string,
    roomId: string,
    action: 'close' | 'reopen' | 'suspend_host',
    reason: string
  ) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/rooms/${encodeURIComponent(roomId)}/moderate`,
      {method: 'POST', body: JSON.stringify({action, reason})},
      token
    );
  },

  resolveRoomReport(
    token: string,
    reportId: string,
    status: RoomReportRecord['status']
  ) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/room-reports/${encodeURIComponent(reportId)}/resolve`,
      {method: 'POST', body: JSON.stringify({status})},
      token
    );
  },

  createStaff(
    token: string,
    payload: {
      username: string;
      displayName: string;
      role: Exclude<AdminRole, 'owner'>;
      password: string;
      permissions: AdminPermission[];
    }
  ) {
    return requestJson<AdminDashboardBundle>(
      '/api/admin/team',
      {method: 'POST', body: JSON.stringify(payload)},
      token
    );
  },

  updateStaffPermissions(
    token: string,
    staffId: string,
    permissions: AdminPermission[],
    active: boolean
  ) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/team/${encodeURIComponent(staffId)}`,
      {method: 'PATCH', body: JSON.stringify({permissions, active})},
      token
    );
  },

  createAnnouncement(
    token: string,
    ann: Omit<AppAnnouncement, 'id' | 'createdAt' | 'createdBy'>
  ) {
    return requestJson<AdminDashboardBundle>(
      '/api/admin/announcements',
      {method: 'POST', body: JSON.stringify(ann)},
      token
    );
  },

  toggleAnnouncement(token: string, annId: string) {
    return requestJson<AdminDashboardBundle>(
      `/api/admin/announcements/${encodeURIComponent(annId)}/toggle`,
      {method: 'POST'},
      token
    );
  },

  updateAppConfig(token: string, next: AppPlatformConfig) {
    return requestJson<AdminDashboardBundle>(
      '/api/admin/app-config',
      {method: 'PATCH', body: JSON.stringify(next)},
      token
    );
  },
};
