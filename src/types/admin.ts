import type {
  MembershipLevelCode,
  MembershipStatus,
  StoreItem,
  UserProfile,
  VipTier,
  VirtualGift,
} from './app.ts';

export type AdminRole = 'owner' | 'assistant_admin' | 'moderator';

export type AdminPermission =
  | 'manage_users'
  | 'manage_balances'
  | 'manage_packages'
  | 'manage_vip_rewards'
  | 'manage_memberships'
  | 'manage_rooms'
  | 'manage_announcements'
  | 'view_analytics';

export type AccountStatus = 'active' | 'suspended' | 'banned';

export interface AdminUserRecord extends UserProfile {
  email: string;
  phone: string;
  accountStatus: AccountStatus;
  statusReason?: string;
  suspendedUntil?: string | null;
  coins: number;
  diamonds: number;
  joinedAt: string;
  vipLevelCode: MembershipLevelCode;
  membershipStatus: MembershipStatus;
  membershipPackageId?: string | null;
  membershipPackageName?: string | null;
  membershipStartedAt?: string | null;
  membershipExpiresAt?: string | null;
}

export interface UserComplaintReport {
  id: string;
  targetUserId: string;
  targetUserName: string;
  reporterName: string;
  category: 'harassment' | 'spam' | 'scam' | 'inappropriate_audio';
  summary: string;
  createdAt: string;
  status: 'pending' | 'action_taken' | 'dismissed';
  resolutionNote?: string;
}

export interface CurrencyPackage {
  id: string;
  currency: 'coins' | 'diamonds';
  nameEn: string;
  nameBn: string;
  quantity: number;
  bonusQuantity: number;
  priceUsd: number;
  priceBdt: number;
  enabled: boolean;
  popular?: boolean;
}

export type AdminTransactionKind =
  | 'package_purchase'
  | 'admin_grant'
  | 'admin_deduct'
  | 'refund';

export interface AdminTransactionRecord {
  id: string;
  referenceCode: string;
  kind: AdminTransactionKind;
  userId: string;
  userName: string;
  packageId?: string;
  currency: 'coins' | 'diamonds';
  quantity: number;
  deltaAmount: number; // positive credit or negative debit
  balanceAfter: number;
  amountUsd: number;
  amountBdt: number;
  gateway:
    | 'bkash_personal'
    | 'nagad_personal'
    | 'bkash_demo'
    | 'nagad_demo'
    | 'card_demo'
    | 'bkash_live'
    | 'nagad_live'
    | 'admin_adjustment';
  status:
    | 'verified_manual'
    | 'verified_demo'
    | 'verified_live'
    | 'completed'
    | 'refunded'
    | 'failed';
  isDemo: boolean;
  createdAt: string;
  performedById: string;
  performedByName: string;
  performedByRole: AdminRole | 'system';
  reason: string;
  refundReason?: string;
  refundedBy?: string;
  idempotencyKey?: string;
}

export interface PaymentContactConfig {
  ownerName: string;
  ownerGmail: string;
  bkashPersonalNumber: string;
  nagadPersonalNumber: string;
  whatsappNumber: string;
}

export type ManualPaymentStatus = 'pending_verification' | 'approved' | 'rejected';

export interface ManualPaymentRequest {
  id: string;
  userId: string;
  userName: string;
  packageId: string;
  packageNameEn: string;
  packageNameBn: string;
  currency: 'coins' | 'diamonds';
  quantity: number;
  amountBdt: number;
  amountUsd: number;
  method: 'bkash' | 'nagad';
  targetNumber: string;
  senderNumber: string;
  transactionId: string;
  status: ManualPaymentStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
}

export type MembershipLevelKey = Exclude<MembershipLevelCode, 'none'>;

export interface MembershipBenefit {
  id: string;
  titleEn: string;
  titleBn: string;
  enabled: boolean;
}

export interface AdminVipPlan {
  id: string;
  tier: Exclude<VipTier, 'none'>;
  levelCode: MembershipLevelKey;
  titleEn: string;
  titleBn: string;
  priceCoins: number;
  priceBdt: number;
  priceUsd: number;
  durationDays: number;
  monthlyCoins: number;
  xpMultiplier: number;
  benefits: MembershipBenefit[];
  enabled: boolean;
  badgeColor: string;
}

export type MembershipTransactionAction =
  | 'purchase'
  | 'renewal'
  | 'grant'
  | 'upgrade'
  | 'downgrade'
  | 'extend'
  | 'expiry_change'
  | 'cancel';

export interface MembershipTransactionRecord {
  id: string;
  userId: string;
  userName: string;
  packageId?: string | null;
  packageName: string;
  tier: VipTier;
  levelCode: MembershipLevelCode;
  action: MembershipTransactionAction;
  amountCoins: number;
  amountBdt: number;
  durationDays: number;
  expiresAt: string | null;
  performedById: string;
  performedByName: string;
  performedByRole: AdminRole | 'user' | 'system';
  reason: string;
  createdAt: string;
}

export interface PublicUserMembershipInfo {
  vipTier: VipTier;
  vipLevelCode: MembershipLevelCode;
  membershipStatus: MembershipStatus;
  membershipPackageId?: string | null;
  membershipPackageName?: string | null;
  membershipExpiresAt?: string | null;
}

export interface AdminVoiceRoomRecord {
  id: string;
  titleEn: string;
  titleBn: string;
  category: 'Music' | 'Chat' | 'International' | 'Poetry';
  languageTag: string;
  hostId: string;
  hostName: string;
  listenerCount: number;
  speakers: Array<{
    seatNumber: number;
    userId: string;
    userName: string;
    isHost: boolean;
    isMuted: boolean;
  }>;
  status: 'live' | 'closed_by_admin';
  hostSuspended: boolean;
}

export interface RoomReportRecord {
  id: string;
  roomId: string;
  roomTitle: string;
  hostId: string;
  hostName: string;
  reporterName: string;
  reason: string;
  createdAt: string;
  status: 'pending' | 'resolved' | 'host_suspended';
}

export interface AdminStaffMember {
  id: string;
  username: string;
  displayName: string;
  role: AdminRole;
  permissions: AdminPermission[];
  active: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AppAnnouncement {
  id: string;
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  audience: 'all' | 'vip' | 'hosts';
  active: boolean;
  createdAt: string;
  createdBy: string;
}

export interface AppPlatformConfig {
  defaultLanguage: 'en' | 'bn';
  bengaliEnabled: boolean;
  englishEnabled: boolean;
  allowNewRegistrations: boolean;
  maintenanceMode: boolean;
  giftCommissionPercent: number;
  welcomeBonusCoins: number;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: AdminRole;
  action: string;
  target: string;
  reason?: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface GatewayHealthStatus {
  bkashConfigured: boolean;
  nagadConfigured: boolean;
  mode: 'demo_preview' | 'hybrid_ready';
}

export interface AdminSessionInfo {
  id: string;
  username: string;
  displayName: string;
  role: AdminRole;
  permissions: AdminPermission[];
}

export interface PublicBootstrapData {
  packages: CurrencyPackage[];
  vipPlans: AdminVipPlan[];
  svipLevelBenefits: Record<MembershipLevelKey, MembershipBenefit[]>;
  userMemberships: Record<string, PublicUserMembershipInfo>;
  gifts: VirtualGift[];
  storeItems: StoreItem[];
  announcements: AppAnnouncement[];
  appConfig: AppPlatformConfig;
  paymentContactConfig: PaymentContactConfig;
  manualPaymentRequests: ManualPaymentRequest[];
  userStatuses: Record<string, {status: AccountStatus; reason?: string}>;
  userWallets: Record<string, {coins: number; diamonds: number}>;
  gatewayMode: 'demo_preview' | 'hybrid_ready';
}

export interface AdminDashboardBundle {
  session: AdminSessionInfo;
  analytics: {
    totalUsers: number;
    activeUsers: number;
    suspendedOrBannedUsers: number;
    pendingComplaints: number;
    liveRoomsCount: number;
    pendingRoomReports: number;
    totalDemoRevenueBdt: number;
    totalDemoRevenueUsd: number;
    verifiedSalesCount: number;
    refundedCount: number;
    coinsInCirculation: number;
    diamondsInCirculation: number;
    totalPackages: number;
    activePackages: number;
    pendingPaymentRequestsCount: number;
    activeMembershipsCount: number;
  };
  users: AdminUserRecord[];
  complaints: UserComplaintReport[];
  packages: CurrencyPackage[];
  transactions: AdminTransactionRecord[];
  manualPaymentRequests: ManualPaymentRequest[];
  paymentContactConfig: PaymentContactConfig;
  gatewayHealth: GatewayHealthStatus;
  vipPlans: AdminVipPlan[];
  svipLevelBenefits: Record<MembershipLevelKey, MembershipBenefit[]>;
  membershipTransactions: MembershipTransactionRecord[];
  gifts: VirtualGift[];
  storeItems: StoreItem[];
  rooms: AdminVoiceRoomRecord[];
  roomReports: RoomReportRecord[];
  staff: AdminStaffMember[];
  announcements: AppAnnouncement[];
  appConfig: AppPlatformConfig;
  auditLogs: AuditLogEntry[];
}
