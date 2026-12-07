import crypto from 'node:crypto';
import type {
  AdminDashboardBundle,
  AdminPermission,
  AdminRole,
  AdminSessionInfo,
  AdminStaffMember,
  AdminTransactionRecord,
  AdminUserRecord,
  AdminVipPlan,
  AdminVoiceRoomRecord,
  AppAnnouncement,
  AppPlatformConfig,
  AuditLogEntry,
  CurrencyPackage,
  GatewayHealthStatus,
  ManualPaymentRequest,
  MembershipBenefit,
  MembershipLevelKey,
  MembershipTransactionRecord,
  PaymentContactConfig,
  PublicBootstrapData,
  PublicUserMembershipInfo,
  RoomReportRecord,
  UserComplaintReport,
} from '../src/types/admin.ts';
import type {
  BadgeItem,
  MembershipLevelCode,
  StoreItem,
  VipTier,
  VirtualGift,
} from '../src/types/app.ts';

interface StoredStaffRecord extends AdminStaffMember {
  passwordHash: string; // scrypt salt:hash
}

const SESSION_SECRET: string =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.trim().length >= 16
    ? process.env.ADMIN_SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expectedBuf = Buffer.from(keyHex, 'hex');
  const actualBuf = crypto.scryptSync(password, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signAdminToken(session: AdminSessionInfo): string {
  const payload = {
    ...session,
    exp: Date.now() + 1000 * 60 * 60 * 8, // 8 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminToken(token: string): AdminSessionInfo | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as
      | (AdminSessionInfo & {exp: number})
      | null;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return {
      id: parsed.id,
      username: parsed.username,
      displayName: parsed.displayName,
      role: parsed.role,
      permissions: parsed.permissions,
    };
  } catch {
    return null;
  }
}

export const ALL_STAFF_PERMISSIONS: AdminPermission[] = [
  'manage_users',
  'manage_balances',
  'manage_packages',
  'manage_vip_rewards',
  'manage_memberships',
  'manage_rooms',
  'manage_announcements',
  'view_analytics',
];

function offsetIsoDays(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function levelRank(code: MembershipLevelCode): number {
  if (code === 'vip') return 1;
  if (code === 'svip1') return 2;
  if (code === 'svip2') return 3;
  if (code === 'svip3') return 4;
  return 0;
}

function tierFromLevelCode(code: MembershipLevelCode): VipTier {
  if (code === 'vip') return 'vip';
  if (code === 'svip1' || code === 'svip2' || code === 'svip3') return 'svip';
  return 'none';
}

function defaultLabelForLevel(code: MembershipLevelCode): string {
  if (code === 'vip') return 'VIP Gold';
  if (code === 'svip1') return 'SVIP 1';
  if (code === 'svip2') return 'SVIP 2';
  if (code === 'svip3') return 'SVIP 3';
  return 'None';
}

const SEED_BADGES: BadgeItem[] = [
  {
    id: 'badge-founder',
    nameEn: 'Early Voice Host',
    nameBn: 'আর্লি ভয়েস হোস্ট',
    kind: 'badge',
    descriptionEn: 'Hosted 25+ friendly international audio sessions.',
    descriptionBn: '২৫টির বেশি আন্তর্জাতিক ভয়েস রুম পরিচালনা করেছেন।',
    unlockedAt: 'Nov 2026',
    rarity: 'rare',
  },
  {
    id: 'medal-harmony',
    nameEn: 'Harmony Medal',
    nameBn: 'হারমনি মেডেল',
    kind: 'medal',
    descriptionEn: 'Recognized for warm bilingual community welcoming.',
    descriptionBn: 'বাংলা ও ইংরেজি কমিউনিটিতে আন্তরিক আড্ডার জন্য সম্মাননা।',
    unlockedAt: 'Nov 2026',
    rarity: 'rare',
  },
  {
    id: 'crown-rose',
    nameEn: 'Rose Crown',
    nameBn: 'রোজ ক্রাউন',
    kind: 'crown',
    descriptionEn: 'Weekly Top 10 Gift Sender & Supporter.',
    descriptionBn: 'সাপ্তাহিক সেরা ১০ গিফট প্রদানকারী ও সমর্থক।',
    unlockedAt: 'Dec 2026',
    rarity: 'royal',
  },
];

class ServerAdminStore {
  #claimedOwnerHash: string | null = null;
  #staff: StoredStaffRecord[] = [];
  #users: AdminUserRecord[];
  #complaints: UserComplaintReport[];
  #packages: CurrencyPackage[];
  #transactions: AdminTransactionRecord[];
  #vipPlans: AdminVipPlan[];
  #svipLevelBenefits: Record<MembershipLevelKey, MembershipBenefit[]>;
  #membershipTransactions: MembershipTransactionRecord[] = [];
  #extraUserMemberships: Record<string, PublicUserMembershipInfo> = {};
  #gifts: VirtualGift[];
  #storeItems: StoreItem[];
  #rooms: AdminVoiceRoomRecord[];
  #roomReports: RoomReportRecord[];
  #announcements: AppAnnouncement[];
  #appConfig: AppPlatformConfig;
  #paymentContactConfig: PaymentContactConfig;
  #manualPaymentRequests: ManualPaymentRequest[] = [];
  #extraUserWallets: Record<string, {coins: number; diamonds: number}> = {};
  #gameRoundsByUser: Record<string, Record<string, number>> = {};
  #lastGamePlayAtByUser: Record<string, number> = {};
  #auditLogs: AuditLogEntry[];
  #processedIdempotencyKeys = new Set<string>();

  constructor() {
    this.#users = [
      {
        id: 'SJ-849201',
        name: 'Aria Chowdhury',
        handle: '@aria.dhaka',
        email: 'aria.dhaka@example.com',
        phone: '+8801711000201',
        country: 'Dhaka, Bangladesh',
        countryCode: 'BD',
        avatarUrl: '/src/assets/images/avatar_aria_1796372534067.jpg',
        initials: 'AC',
        avatarTint: 'from-pink-500 to-purple-600',
        bio: 'Late-night acoustic sessions, Bengali poetry & international coffee chats.',
        level: 24,
        xp: 4820,
        nextLevelXp: 6000,
        vipTier: 'vip',
        equippedFrameId: 'frame-rose-petal',
        equippedMicRingId: 'mic-aurora-pulse',
        followersCount: 1420,
        followingCount: 318,
        visitorsCount: 89,
        friendsCount: 46,
        familyCount: 6,
        badges: SEED_BADGES,
        ownedItemIds: ['frame-rose-petal', 'mic-aurora-pulse'],
        isOnline: true,
        accountStatus: 'active',
        coins: 2450,
        diamonds: 1180,
        joinedAt: '2026-09-14',
        vipLevelCode: 'vip',
        membershipStatus: 'active',
        membershipPackageId: 'vip-gold-30',
        membershipPackageName: 'VIP Gold (30 Days)',
        membershipStartedAt: offsetIsoDays(-8),
        membershipExpiresAt: offsetIsoDays(22),
      },
      {
        id: 'SJ-204118',
        name: 'Rafi Hasan',
        handle: '@rafi.sound',
        email: 'rafi.sound@example.com',
        phone: '+447700900118',
        country: 'London, UK',
        countryCode: 'GB',
        avatarUrl: '/src/assets/images/avatar_rafi_1796372535217.jpg',
        initials: 'RH',
        avatarTint: 'from-purple-600 to-pink-500',
        bio: 'Sound designer & host of Midnight Dhaka Acoustic.',
        level: 31,
        xp: 7400,
        nextLevelXp: 9000,
        vipTier: 'svip',
        equippedFrameId: 'frame-royal-plum',
        equippedMicRingId: 'mic-aurora-pulse',
        followersCount: 3890,
        followingCount: 410,
        visitorsCount: 215,
        friendsCount: 92,
        familyCount: 8,
        badges: [SEED_BADGES[0], SEED_BADGES[2]],
        ownedItemIds: ['frame-royal-plum', 'mic-aurora-pulse'],
        isOnline: true,
        accountStatus: 'active',
        coins: 8900,
        diamonds: 4650,
        joinedAt: '2026-08-02',
        vipLevelCode: 'svip2',
        membershipStatus: 'active',
        membershipPackageId: 'svip-2-30',
        membershipPackageName: 'SVIP 2 Royal (30 Days)',
        membershipStartedAt: offsetIsoDays(-12),
        membershipExpiresAt: offsetIsoDays(45),
      },
      {
        id: 'SJ-551904',
        name: 'Meera Sen',
        handle: '@meera.art',
        email: 'meera.art@example.com',
        phone: '+919830000904',
        country: 'Kolkata, India',
        countryCode: 'IN',
        avatarUrl: '/src/assets/images/avatar_meera_1796372535406.jpg',
        initials: 'MS',
        avatarTint: 'from-rose-500 to-purple-500',
        bio: 'Illustrator, Rabindra Sangeet lover & late night tea enthusiast.',
        level: 19,
        xp: 3100,
        nextLevelXp: 4000,
        vipTier: 'vip',
        equippedFrameId: 'frame-rose-petal',
        equippedMicRingId: null,
        followersCount: 980,
        followingCount: 275,
        visitorsCount: 64,
        friendsCount: 38,
        familyCount: 5,
        badges: [SEED_BADGES[1]],
        ownedItemIds: ['frame-rose-petal'],
        isOnline: true,
        accountStatus: 'active',
        coins: 1240,
        diamonds: 920,
        joinedAt: '2026-10-05',
        vipLevelCode: 'vip',
        membershipStatus: 'active',
        membershipPackageId: 'vip-gold-30',
        membershipPackageName: 'VIP Gold (30 Days)',
        membershipStartedAt: offsetIsoDays(-20),
        membershipExpiresAt: offsetIsoDays(10),
      },
      {
        id: 'SJ-773012',
        name: 'Tariq Rahman',
        handle: '@tariq.to',
        email: 'tariq.to@example.com',
        phone: '+14165550112',
        country: 'Toronto, Canada',
        countryCode: 'CA',
        initials: 'TR',
        avatarTint: 'from-fuchsia-600 to-indigo-600',
        bio: 'Building bridges between Toronto and Sylhet.',
        level: 16,
        xp: 2290,
        nextLevelXp: 3200,
        vipTier: 'none',
        equippedFrameId: null,
        equippedMicRingId: null,
        followersCount: 540,
        followingCount: 190,
        visitorsCount: 31,
        friendsCount: 24,
        familyCount: 3,
        badges: [SEED_BADGES[0]],
        ownedItemIds: [],
        isOnline: true,
        accountStatus: 'active',
        coins: 610,
        diamonds: 140,
        joinedAt: '2026-10-19',
        vipLevelCode: 'none',
        membershipStatus: 'none',
        membershipPackageId: null,
        membershipPackageName: null,
        membershipStartedAt: null,
        membershipExpiresAt: null,
      },
      {
        id: 'SJ-908341',
        name: 'Yuki Tanaka',
        handle: '@yuki.tokyo',
        email: 'yuki.tokyo@example.com',
        phone: '+819012340341',
        country: 'Tokyo, Japan',
        countryCode: 'JP',
        initials: 'YT',
        avatarTint: 'from-pink-500 to-violet-600',
        bio: 'Learning Bengali phrases & hosting calm study/music lounges.',
        level: 28,
        xp: 6150,
        nextLevelXp: 7500,
        vipTier: 'svip',
        equippedFrameId: 'frame-royal-plum',
        equippedMicRingId: 'mic-aurora-pulse',
        followersCount: 2610,
        followingCount: 184,
        visitorsCount: 142,
        friendsCount: 51,
        familyCount: 4,
        badges: [SEED_BADGES[1], SEED_BADGES[2]],
        ownedItemIds: ['frame-royal-plum'],
        isOnline: false,
        accountStatus: 'active',
        coins: 5400,
        diamonds: 3120,
        joinedAt: '2026-08-29',
        vipLevelCode: 'svip3',
        membershipStatus: 'active',
        membershipPackageId: 'svip-3-30',
        membershipPackageName: 'SVIP 3 Sovereign (30 Days)',
        membershipStartedAt: offsetIsoDays(-5),
        membershipExpiresAt: offsetIsoDays(60),
      },
      {
        id: 'SJ-334782',
        name: 'Nadia Karim',
        handle: '@nadia.dxb',
        email: 'nadia.dxb@example.com',
        phone: '+971505554782',
        country: 'Dubai, UAE',
        countryCode: 'AE',
        initials: 'NK',
        avatarTint: 'from-rose-600 to-purple-700',
        bio: 'Travel stories, Arabic & Bengali fusion playlists.',
        level: 22,
        xp: 4100,
        nextLevelXp: 5200,
        vipTier: 'vip',
        equippedFrameId: 'frame-rose-petal',
        equippedMicRingId: null,
        followersCount: 1830,
        followingCount: 402,
        visitorsCount: 95,
        friendsCount: 60,
        familyCount: 6,
        badges: [SEED_BADGES[0], SEED_BADGES[1]],
        ownedItemIds: ['frame-rose-petal'],
        isOnline: true,
        accountStatus: 'active',
        coins: 1920,
        diamonds: 780,
        joinedAt: '2026-09-28',
        vipLevelCode: 'vip',
        membershipStatus: 'expired',
        membershipPackageId: 'vip-gold-30',
        membershipPackageName: 'VIP Gold (30 Days)',
        membershipStartedAt: offsetIsoDays(-33),
        membershipExpiresAt: offsetIsoDays(-3),
      },
    ];

    this.#complaints = [
      {
        id: 'rep-101',
        targetUserId: 'SJ-773012',
        targetUserName: 'Tariq Rahman',
        reporterName: 'Nadia Karim',
        category: 'spam',
        summary: 'Repeated promotional link messages in room text chat.',
        createdAt: '25m ago',
        status: 'pending',
      },
      {
        id: 'rep-102',
        targetUserId: 'SJ-334782',
        targetUserName: 'Nadia Karim',
        reporterName: 'Tariq Rahman',
        category: 'inappropriate_audio',
        summary: 'Loud background audio during open mic segment.',
        createdAt: '3h ago',
        status: 'pending',
      },
    ];

    this.#packages = [
      {
        id: 'pkg-c500',
        currency: 'coins',
        nameEn: 'Starter Rose Pack',
        nameBn: 'স্টার্টার রোজ প্যাক',
        quantity: 500,
        bonusQuantity: 25,
        priceUsd: 1.99,
        priceBdt: 220,
        enabled: true,
      },
      {
        id: 'pkg-c1200',
        currency: 'coins',
        nameEn: 'Popular Adda Pack',
        nameBn: 'পপুলার আড্ডা প্যাক',
        quantity: 1200,
        bonusQuantity: 120,
        priceUsd: 4.49,
        priceBdt: 490,
        enabled: true,
        popular: true,
      },
      {
        id: 'pkg-c3000',
        currency: 'coins',
        nameEn: 'Royal Host Pack',
        nameBn: 'রয়্যাল হোস্ট প্যাক',
        quantity: 3000,
        bonusQuantity: 400,
        priceUsd: 9.99,
        priceBdt: 1090,
        enabled: true,
      },
      {
        id: 'pkg-d500',
        currency: 'diamonds',
        nameEn: 'Creator Diamond Bundle',
        nameBn: 'ক্রিয়েটর ডায়মন্ড বান্ডেল',
        quantity: 500,
        bonusQuantity: 50,
        priceUsd: 3.49,
        priceBdt: 380,
        enabled: true,
      },
    ];

    this.#transactions = [
      {
        id: 'pay-9001',
        referenceCode: 'DEMO-BK-9001',
        kind: 'package_purchase',
        userId: 'SJ-849201',
        userName: 'Aria Chowdhury',
        packageId: 'pkg-c1200',
        currency: 'coins',
        quantity: 1320,
        deltaAmount: 1320,
        balanceAfter: 2450,
        amountUsd: 4.49,
        amountBdt: 490,
        gateway: 'bkash_demo',
        status: 'verified_demo',
        isDemo: true,
        createdAt: 'Dec 05, 2026 · 03:10 PM',
        performedById: 'SYSTEM',
        performedByName: 'bKash Demo Checkout',
        performedByRole: 'system',
        reason: 'Purchased Popular Adda Pack (Demo)',
      },
      {
        id: 'pay-9002',
        referenceCode: 'DEMO-NG-9002',
        kind: 'package_purchase',
        userId: 'SJ-204118',
        userName: 'Rafi Hasan',
        packageId: 'pkg-c3000',
        currency: 'coins',
        quantity: 3400,
        deltaAmount: 3400,
        balanceAfter: 8900,
        amountUsd: 9.99,
        amountBdt: 1090,
        gateway: 'nagad_demo',
        status: 'verified_demo',
        isDemo: true,
        createdAt: 'Dec 04, 2026 · 08:05 PM',
        performedById: 'SYSTEM',
        performedByName: 'Nagad Demo Checkout',
        performedByRole: 'system',
        reason: 'Purchased Royal Host Pack (Demo)',
      },
      {
        id: 'pay-9003',
        referenceCode: 'DEMO-CD-9003',
        kind: 'package_purchase',
        userId: 'SJ-908341',
        userName: 'Yuki Tanaka',
        packageId: 'pkg-c500',
        currency: 'coins',
        quantity: 525,
        deltaAmount: 525,
        balanceAfter: 5400,
        amountUsd: 1.99,
        amountBdt: 220,
        gateway: 'card_demo',
        status: 'verified_demo',
        isDemo: true,
        createdAt: 'Dec 02, 2026 · 11:45 AM',
        performedById: 'SYSTEM',
        performedByName: 'Card Demo Checkout',
        performedByRole: 'system',
        reason: 'Purchased Starter Rose Pack (Demo)',
      },
    ];

    this.#svipLevelBenefits = {
      vip: [
        {
          id: 'ben-vip-badge',
          titleEn: 'Pink VIP Crown badge across rooms & chat',
          titleBn: 'রুম ও চ্যাটে গোলাপি ভিআইপি ক্রাউন ব্যাজ',
          enabled: true,
        },
        {
          id: 'ben-vip-xp',
          titleEn: '1.25x Level Experience (XP) boost',
          titleBn: '১.২৫x দ্রুত লেভেল ও XP বৃদ্ধি',
          enabled: true,
        },
        {
          id: 'ben-vip-seat',
          titleEn: 'Priority seat request in live voice rooms',
          titleBn: 'লাইভ ভয়েস রুমে অগ্রাধিকার সিট রিকোয়েস্ট',
          enabled: true,
        },
        {
          id: 'ben-vip-gifts',
          titleEn: 'Exclusive VIP gift animation pack unlocked',
          titleBn: 'এক্সক্লুসিভ ভিআইপি গিফট অ্যানিমেশন আনলক',
          enabled: true,
        },
      ],
      svip1: [
        {
          id: 'ben-svip1-crown',
          titleEn: 'SVIP 1 Amethyst Crown & room entrance banner',
          titleBn: 'SVIP 1 অ্যামেথিস্ট ক্রাউন ও রুম এন্ট্রি ব্যানার',
          enabled: true,
        },
        {
          id: 'ben-svip1-xp',
          titleEn: '1.5x Level Experience (XP) boost',
          titleBn: '১.৫x দ্রুত লেভেল ও XP বৃদ্ধি',
          enabled: true,
        },
        {
          id: 'ben-svip1-stealth',
          titleEn: 'Stealth profile visitor browsing mode',
          titleBn: 'প্রোফাইল ভিজিটর স্টিলথ প্রাইভেসি মোড',
          enabled: true,
        },
      ],
      svip2: [
        {
          id: 'ben-svip2-crown',
          titleEn: 'SVIP 2 Royal Crest & animated gradient chat bubble',
          titleBn: 'SVIP 2 রয়্যাল ক্রেস্ট ও অ্যানিমেটেড চ্যাট বাবল',
          enabled: true,
        },
        {
          id: 'ben-svip2-xp',
          titleEn: '1.8x Level Experience (XP) boost + Room Pin highlight',
          titleBn: '১.৮x XP বৃদ্ধি ও রুমে স্পেশাল হাইলাইট',
          enabled: true,
        },
        {
          id: 'ben-svip2-shield',
          titleEn: 'Anti-kick room seat shield & priority host queue',
          titleBn: 'রুম সিট সুরক্ষা ও প্রায়োরিটি হোস্ট সাপোর্ট',
          enabled: true,
        },
      ],
      svip3: [
        {
          id: 'ben-svip3-crown',
          titleEn: 'SVIP 3 Sovereign Diamond Aura & global arrival chime',
          titleBn: 'SVIP 3 সোভারিন ডায়মন্ড অরা ও গ্লোবাল এন্ট্রি ইফেক্ট',
          enabled: true,
        },
        {
          id: 'ben-svip3-xp',
          titleEn: '2.2x Level Experience (XP) boost + VIP concierge support',
          titleBn: '২.২x XP বৃদ্ধি ও ডাইরেক্ট ওনার কনসিয়ার্জ সাপোর্ট',
          enabled: true,
        },
        {
          id: 'ben-svip3-private',
          titleEn: 'Unlimited private room theme & mystery visitor cloak',
          titleBn: 'আনলিমিটেড প্রাইভেট রুম থিম ও মিস্ট্রি ভিজিটর ক্লোক',
          enabled: true,
        },
      ],
    };

    this.#vipPlans = [
      {
        id: 'vip-gold-30',
        tier: 'vip',
        levelCode: 'vip',
        titleEn: 'VIP Gold (30 Days)',
        titleBn: 'ভিআইপি গোল্ড (৩০ দিন)',
        priceCoins: 600,
        priceBdt: 199,
        priceUsd: 1.99,
        durationDays: 30,
        monthlyCoins: 600,
        xpMultiplier: 1.25,
        benefits: this.#svipLevelBenefits.vip.map((b) => ({...b})),
        enabled: true,
        badgeColor: 'pink',
      },
      {
        id: 'svip-1-30',
        tier: 'svip',
        levelCode: 'svip1',
        titleEn: 'SVIP 1 Emerald (30 Days)',
        titleBn: 'এসভিআইপি ১ (৩০ দিন)',
        priceCoins: 1200,
        priceBdt: 450,
        priceUsd: 4.49,
        durationDays: 30,
        monthlyCoins: 1200,
        xpMultiplier: 1.5,
        benefits: this.#svipLevelBenefits.svip1.map((b) => ({...b})),
        enabled: true,
        badgeColor: 'fuchsia',
      },
      {
        id: 'svip-2-30',
        tier: 'svip',
        levelCode: 'svip2',
        titleEn: 'SVIP 2 Royal (30 Days)',
        titleBn: 'এসভিআইপি ২ রয়্যাল (৩০ দিন)',
        priceCoins: 2400,
        priceBdt: 890,
        priceUsd: 8.99,
        durationDays: 30,
        monthlyCoins: 2400,
        xpMultiplier: 1.8,
        benefits: this.#svipLevelBenefits.svip2.map((b) => ({...b})),
        enabled: true,
        badgeColor: 'purple',
      },
      {
        id: 'svip-3-30',
        tier: 'svip',
        levelCode: 'svip3',
        titleEn: 'SVIP 3 Sovereign (30 Days)',
        titleBn: 'এসভিআইপি ৩ সোভারিন (৩০ দিন)',
        priceCoins: 4800,
        priceBdt: 1690,
        priceUsd: 16.99,
        durationDays: 30,
        monthlyCoins: 4800,
        xpMultiplier: 2.2,
        benefits: this.#svipLevelBenefits.svip3.map((b) => ({...b})),
        enabled: true,
        badgeColor: 'violet',
      },
    ];

    this.#membershipTransactions = [
      {
        id: 'mship-tx-3001',
        userId: 'SJ-908341',
        userName: 'Yuki Tanaka',
        packageId: 'svip-3-30',
        packageName: 'SVIP 3 Sovereign (30 Days)',
        tier: 'svip',
        levelCode: 'svip3',
        action: 'purchase',
        amountCoins: 4800,
        amountBdt: 1690,
        durationDays: 30,
        expiresAt: offsetIsoDays(60),
        performedById: 'SJ-908341',
        performedByName: 'Yuki Tanaka',
        performedByRole: 'user',
        reason: 'Purchased SVIP 3 Sovereign package with Coins',
        createdAt: 'Dec 05, 2026 · 01:20 PM',
      },
      {
        id: 'mship-tx-3002',
        userId: 'SJ-204118',
        userName: 'Rafi Hasan',
        packageId: 'svip-2-30',
        packageName: 'SVIP 2 Royal (30 Days)',
        tier: 'svip',
        levelCode: 'svip2',
        action: 'renewal',
        amountCoins: 2400,
        amountBdt: 890,
        durationDays: 30,
        expiresAt: offsetIsoDays(45),
        performedById: 'SJ-204118',
        performedByName: 'Rafi Hasan',
        performedByRole: 'user',
        reason: 'Renewed SVIP 2 Royal membership for 30 days',
        createdAt: 'Dec 04, 2026 · 06:15 PM',
      },
      {
        id: 'mship-tx-3003',
        userId: 'SJ-849201',
        userName: 'Aria Chowdhury',
        packageId: 'vip-gold-30',
        packageName: 'VIP Gold (30 Days)',
        tier: 'vip',
        levelCode: 'vip',
        action: 'purchase',
        amountCoins: 600,
        amountBdt: 199,
        durationDays: 30,
        expiresAt: offsetIsoDays(22),
        performedById: 'SJ-849201',
        performedByName: 'Aria Chowdhury',
        performedByRole: 'user',
        reason: 'Activated VIP Gold membership',
        createdAt: 'Dec 01, 2026 · 04:00 PM',
      },
    ];

    this.#gifts = [
      {id: 'gift-rose', nameEn: 'Velvet Rose', nameBn: 'ভেলভেট গোলাপ', coinCost: 15, diamondYield: 12, tier: 'classic', artType: 'rose'},
      {id: 'gift-lotus', nameEn: 'Purple Lotus', nameBn: 'বেগুনি পদ্ম', coinCost: 45, diamondYield: 36, tier: 'classic', artType: 'lotus'},
      {id: 'gift-mic', nameEn: 'Golden Mic', nameBn: 'গোল্ডেন মাইক', coinCost: 99, diamondYield: 80, tier: 'premium', artType: 'mic'},
      {id: 'gift-lantern', nameEn: 'Dhaka Lantern', nameBn: 'ঢাকা ফানুস', coinCost: 150, diamondYield: 120, tier: 'premium', artType: 'lantern'},
      {id: 'gift-heart', nameEn: 'Diamond Heart', nameBn: 'ডায়মন্ড হার্ট', coinCost: 299, diamondYield: 240, tier: 'premium', artType: 'heart'},
      {id: 'gift-star', nameEn: 'Shooting Star', nameBn: 'শুটিং স্টার', coinCost: 500, diamondYield: 400, tier: 'royal', artType: 'star'},
      {id: 'gift-moon', nameEn: 'Crescent Serenade', nameBn: 'চাঁদের সেরেনাড', coinCost: 850, diamondYield: 680, tier: 'royal', artType: 'moon'},
      {id: 'gift-crown', nameEn: 'Sobar Jan Crown', nameBn: 'সবার জান ক্রাউন', coinCost: 1500, diamondYield: 1200, tier: 'royal', artType: 'crown'},
    ];

    this.#storeItems = [
      {
        id: 'frame-rose-petal',
        nameEn: 'Rose Petal Halo',
        nameBn: 'রোজ পেটাল হ্যালো',
        category: 'frame',
        priceCoins: 350,
        previewColor: 'from-pink-500 to-rose-400',
        descriptionEn: 'Soft rose gradient portrait border across rooms and feed.',
        descriptionBn: 'রুম ও ফিডে প্রোফাইলের চারপাশে গোলাপি আলোর ফ্রেম।',
      },
      {
        id: 'frame-royal-plum',
        nameEn: 'Royal Amethyst Ring',
        nameBn: 'রয়্যাল অ্যামেথিস্ট রিং',
        category: 'frame',
        priceCoins: 650,
        previewColor: 'from-purple-600 to-fuchsia-500',
        descriptionEn: 'Regal violet aura tailored for SVIP and top hosts.',
        descriptionBn: 'হোস্ট ও এসভিআইপি সদস্যদের জন্য বেগুনি রয়্যাল ফ্রেম।',
      },
      {
        id: 'mic-aurora-pulse',
        nameEn: 'Aurora Mic Wave',
        nameBn: 'অরোরা মাইক ওয়েভ',
        category: 'mic_ring',
        priceCoins: 280,
        previewColor: 'from-fuchsia-500 to-purple-600',
        descriptionEn: 'Glowing rose-purple ring around your voice seat when speaking.',
        descriptionBn: 'কথা বলার সময় আপনার ভয়েস সিটে গোলাপি-বেগুনি রিং দেখাবে।',
      },
      {
        id: 'entrance-dhaka-lights',
        nameEn: 'Twilight Lantern Entry',
        nameBn: 'সন্ধ্যার ফানুস এন্ট্রি',
        category: 'entrance',
        priceCoins: 900,
        previewColor: 'from-pink-600 to-violet-700',
        descriptionEn: 'Signature banner announcement whenever you enter a voice room.',
        descriptionBn: 'যেকোনো রুমে ঢুকলেই বিশেষ শুভেচ্ছা ব্যানার দেখা যাবে।',
      },
    ];

    this.#rooms = [
      {
        id: 'room-dhaka-rooftop',
        titleEn: 'Dhaka Rooftop Adda & Acoustic',
        titleBn: 'ঢাকা ছাদের আড্ডা ও গান',
        category: 'Music',
        languageTag: 'বাংলা · English',
        hostId: 'SJ-204118',
        hostName: 'Rafi Hasan',
        listenerCount: 148,
        status: 'live',
        hostSuspended: false,
        speakers: [
          {seatNumber: 1, userId: 'SJ-204118', userName: 'Rafi Hasan', isHost: true, isMuted: false},
          {seatNumber: 2, userId: 'SJ-551904', userName: 'Meera Sen', isHost: false, isMuted: false},
          {seatNumber: 3, userId: 'SJ-908341', userName: 'Yuki Tanaka', isHost: false, isMuted: true},
          {seatNumber: 5, userId: 'SJ-334782', userName: 'Nadia Karim', isHost: false, isMuted: false},
        ],
      },
      {
        id: 'room-global-lounge',
        titleEn: 'Global Friends & Language Exchange',
        titleBn: 'গ্লোবাল ফ্রেন্ডস ও ভাষা আড্ডা',
        category: 'International',
        languageTag: 'English · বাংলা · 日本語',
        hostId: 'SJ-908341',
        hostName: 'Yuki Tanaka',
        listenerCount: 94,
        status: 'live',
        hostSuspended: false,
        speakers: [
          {seatNumber: 1, userId: 'SJ-908341', userName: 'Yuki Tanaka', isHost: true, isMuted: false},
          {seatNumber: 2, userId: 'SJ-773012', userName: 'Tariq Rahman', isHost: false, isMuted: false},
        ],
      },
      {
        id: 'room-sylhet-poetry',
        titleEn: 'Midnight Poetry & Tea Stories',
        titleBn: 'রাতের কবিতা ও চায়ের গল্প',
        category: 'Poetry',
        languageTag: 'বাংলা',
        hostId: 'SJ-551904',
        hostName: 'Meera Sen',
        listenerCount: 62,
        status: 'live',
        hostSuspended: false,
        speakers: [
          {seatNumber: 1, userId: 'SJ-551904', userName: 'Meera Sen', isHost: true, isMuted: false},
        ],
      },
    ];

    this.#roomReports = [
      {
        id: 'rrep-1',
        roomId: 'room-global-lounge',
        roomTitle: 'Global Friends & Language Exchange',
        hostId: 'SJ-908341',
        hostName: 'Yuki Tanaka',
        reporterName: 'Tariq Rahman',
        reason: 'Off-topic spam guest joined Seat #4 briefly.',
        createdAt: '40m ago',
        status: 'pending',
      },
    ];

    this.#announcements = [
      {
        id: 'ann-1',
        titleEn: 'Winter Acoustic Festival on Sobar Jan',
        titleBn: 'সবার জান-এ শীতকালীন অ্যাকোস্টিক উৎসব',
        bodyEn: 'Join live bilingual music rooms every Friday 9 PM Dhaka time for bonus XP!',
        bodyBn: 'প্রতি শুক্রবার রাত ৯টায় লাইভ বাংলা-ইংরেজি মিউজিক রুমে যোগ দিন এবং বোনাস XP জিতুন!',
        audience: 'all',
        active: true,
        createdAt: 'Today',
        createdBy: 'Owner',
      },
    ];

    this.#appConfig = {
      defaultLanguage: 'en',
      bengaliEnabled: true,
      englishEnabled: true,
      allowNewRegistrations: true,
      maintenanceMode: false,
      giftCommissionPercent: 20,
      welcomeBonusCoins: 200,
    };

    this.#paymentContactConfig = {
      ownerName: 'Rakib',
      ownerGmail: 'rmr290141@gmail.com',
      bkashPersonalNumber: '01627230429',
      nagadPersonalNumber: '01627230429',
      whatsappNumber: '01605980679',
    };

    this.#auditLogs = [
      {
        id: 'audit-seed-1',
        actorId: 'OWNER',
        actorName: 'System Bootstrap',
        actorRole: 'owner',
        action: 'SERVER_INITIALIZED',
        target: 'Sobar Jan Admin Core',
        reason: 'Server-side RBAC, ledger protection, and gateway readiness initialized.',
        timestamp: new Date().toISOString(),
        severity: 'info',
      },
    ];
  }

  private getEnvOwnerPasscode(): string | null {
    const val = process.env.ADMIN_OWNER_PASSCODE?.trim();
    return val && val.length > 0 ? val : null;
  }

  getAuthStatus(): {
    ownerConfigured: boolean;
    envPasscodeActive: boolean;
    gatewayMode: 'demo_preview' | 'hybrid_ready';
  } {
    const envActive = this.getEnvOwnerPasscode() !== null;
    const ownerConfigured = envActive || this.#claimedOwnerHash !== null;
    const gh = this.getGatewayHealth();
    return {
      ownerConfigured,
      envPasscodeActive: envActive,
      gatewayMode: gh.mode,
    };
  }

  claimInitialOwner(password: string): {ok: boolean; error?: string; session?: AdminSessionInfo} {
    if (this.getEnvOwnerPasscode() !== null) {
      return {ok: false, error: 'Owner passcode is already configured via server environment Secrets.'};
    }
    if (this.#claimedOwnerHash !== null) {
      return {ok: false, error: 'Owner password has already been claimed.'};
    }
    if (password.length < 8) {
      return {ok: false, error: 'Owner password must be at least 8 characters.'};
    }
    this.#claimedOwnerHash = hashPasswordScrypt(password);
    const session: AdminSessionInfo = {
      id: 'OWNER',
      username: 'owner',
      displayName: 'Sobar Jan Owner',
      role: 'owner',
      permissions: [...ALL_STAFF_PERMISSIONS],
    };
    this.appendAudit(session, 'OWNER_CLAIMED', 'Owner Super Admin', 'Initial first-run owner password claimed.', 'critical');
    return {ok: true, session};
  }

  authenticateOwner(passcode: string): AdminSessionInfo | null {
    const envPass = this.getEnvOwnerPasscode();
    if (envPass !== null) {
      if (!safeEqualStrings(passcode, envPass)) return null;
    } else if (this.#claimedOwnerHash !== null) {
      if (!verifyPasswordScrypt(passcode, this.#claimedOwnerHash)) return null;
    } else {
      return null;
    }

    const session: AdminSessionInfo = {
      id: 'OWNER',
      username: 'owner',
      displayName: 'Sobar Jan Owner',
      role: 'owner',
      permissions: [...ALL_STAFF_PERMISSIONS],
    };
    this.appendAudit(session, 'ADMIN_LOGIN', 'Owner Console', 'Authenticated via server verification.', 'info');
    return session;
  }

  authenticateStaff(username: string, password: string): AdminSessionInfo | null {
    const found = this.#staff.find(
      (s) => s.username.toLowerCase() === username.trim().toLowerCase() && s.active
    );
    if (!found) return null;
    if (!verifyPasswordScrypt(password, found.passwordHash)) return null;
    found.lastLoginAt = new Date().toISOString();
    const session: AdminSessionInfo = {
      id: found.id,
      username: found.username,
      displayName: found.displayName,
      role: found.role,
      permissions: [...found.permissions],
    };
    this.appendAudit(session, 'STAFF_LOGIN', found.username, 'Staff account authenticated.', 'info');
    return session;
  }

  appendAudit(
    actor: AdminSessionInfo,
    action: string,
    target: string,
    reason: string | undefined,
    severity: AuditLogEntry['severity']
  ) {
    this.#auditLogs.unshift({
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actorId: actor.id,
      actorName: actor.displayName,
      actorRole: actor.role,
      action,
      target,
      reason,
      timestamp: new Date().toISOString(),
      severity,
    });
  }

  getGatewayHealth(): GatewayHealthStatus {
    const bkashConfigured = Boolean(
      process.env.BKASH_APP_KEY?.trim() &&
        process.env.BKASH_APP_SECRET?.trim() &&
        process.env.BKASH_USERNAME?.trim() &&
        process.env.BKASH_PASSWORD?.trim()
    );
    const nagadConfigured = Boolean(
      process.env.NAGAD_MERCHANT_ID?.trim() &&
        process.env.NAGAD_PUBLIC_KEY?.trim() &&
        process.env.NAGAD_PRIVATE_KEY?.trim()
    );
    return {
      bkashConfigured,
      nagadConfigured,
      mode: bkashConfigured || nagadConfigured ? 'hybrid_ready' : 'demo_preview',
    };
  }

  resolveLiveSession(session: AdminSessionInfo): AdminSessionInfo | null {
    if (session.role === 'owner') return session;
    const staff = this.#staff.find((s) => s.id === session.id);
    if (!staff || !staff.active) return null;
    return {
      ...session,
      permissions: [...staff.permissions],
    };
  }

  private cloneLevelBenefits(): Record<MembershipLevelKey, MembershipBenefit[]> {
    return {
      vip: this.#svipLevelBenefits.vip.map((b) => ({...b})),
      svip1: this.#svipLevelBenefits.svip1.map((b) => ({...b})),
      svip2: this.#svipLevelBenefits.svip2.map((b) => ({...b})),
      svip3: this.#svipLevelBenefits.svip3.map((b) => ({...b})),
    };
  }

  private refreshExpiredMemberships() {
    const now = Date.now();
    for (const u of this.#users) {
      if (u.membershipStatus === 'active' && u.membershipExpiresAt) {
        const expMs = Date.parse(u.membershipExpiresAt);
        if (!Number.isNaN(expMs) && expMs < now) {
          u.membershipStatus = 'expired';
          u.vipTier = 'none';
        }
      }
    }
    for (const key of Object.keys(this.#extraUserMemberships)) {
      const m = this.#extraUserMemberships[key];
      if (m.membershipStatus === 'active' && m.membershipExpiresAt) {
        const expMs = Date.parse(m.membershipExpiresAt);
        if (!Number.isNaN(expMs) && expMs < now) {
          m.membershipStatus = 'expired';
          m.vipTier = 'none';
        }
      }
    }
  }

  getPublicBootstrap(): PublicBootstrapData {
    this.refreshExpiredMemberships();
    const userStatuses: PublicBootstrapData['userStatuses'] = {};
    const userWallets: PublicBootstrapData['userWallets'] = {
      ...this.#extraUserWallets,
    };
    const userMemberships: PublicBootstrapData['userMemberships'] = {
      ...this.#extraUserMemberships,
    };
    for (const u of this.#users) {
      userStatuses[u.id] = {status: u.accountStatus, reason: u.statusReason};
      userWallets[u.id] = {coins: u.coins, diamonds: u.diamonds};
      userMemberships[u.id] = {
        vipTier: u.vipTier,
        vipLevelCode: u.vipLevelCode,
        membershipStatus: u.membershipStatus,
        membershipPackageId: u.membershipPackageId,
        membershipPackageName: u.membershipPackageName,
        membershipExpiresAt: u.membershipExpiresAt,
      };
    }
    return {
      packages: this.#packages.filter((p) => p.enabled),
      vipPlans: this.#vipPlans
        .filter((v) => v.enabled)
        .map((v) => ({...v, benefits: v.benefits.map((b) => ({...b}))})),
      svipLevelBenefits: this.cloneLevelBenefits(),
      userMemberships,
      gifts: [...this.#gifts],
      storeItems: [...this.#storeItems],
      announcements: this.#announcements.filter((a) => a.active),
      appConfig: {...this.#appConfig},
      paymentContactConfig: {...this.#paymentContactConfig},
      manualPaymentRequests: [...this.#manualPaymentRequests],
      userStatuses,
      userWallets,
      gatewayMode: this.getGatewayHealth().mode,
    };
  }

  getDashboardBundle(session: AdminSessionInfo): AdminDashboardBundle {
    this.refreshExpiredMemberships();
    const verifiedSales = this.#transactions.filter(
      (t) => t.kind === 'package_purchase' && t.status !== 'refunded' && t.status !== 'failed'
    );
    const refunded = this.#transactions.filter(
      (t) => t.kind === 'package_purchase' && t.status === 'refunded'
    );
    const isOwner = session.role === 'owner';

    return {
      session,
      analytics: {
        totalUsers: this.#users.length,
        activeUsers: this.#users.filter((u) => u.accountStatus === 'active').length,
        suspendedOrBannedUsers: this.#users.filter((u) => u.accountStatus !== 'active').length,
        pendingComplaints: this.#complaints.filter((c) => c.status === 'pending').length,
        liveRoomsCount: this.#rooms.filter((r) => r.status === 'live').length,
        pendingRoomReports: this.#roomReports.filter((r) => r.status === 'pending').length,
        totalDemoRevenueBdt: verifiedSales.reduce((sum, t) => sum + t.amountBdt, 0),
        totalDemoRevenueUsd: Number(
          verifiedSales.reduce((sum, t) => sum + t.amountUsd, 0).toFixed(2)
        ),
        verifiedSalesCount: verifiedSales.length,
        refundedCount: refunded.length,
        coinsInCirculation: this.#users.reduce((sum, u) => sum + u.coins, 0),
        diamondsInCirculation: this.#users.reduce((sum, u) => sum + u.diamonds, 0),
        totalPackages: this.#packages.length,
        activePackages: this.#packages.filter((p) => p.enabled).length,
        pendingPaymentRequestsCount: this.#manualPaymentRequests.filter(
          (r) => r.status === 'pending_verification'
        ).length,
        activeMembershipsCount: this.#users.filter(
          (u) => u.membershipStatus === 'active'
        ).length,
      },
      users: this.#users.map((u) => ({...u})),
      complaints: [...this.#complaints],
      packages: [...this.#packages],
      transactions: [...this.#transactions],
      manualPaymentRequests: [...this.#manualPaymentRequests],
      paymentContactConfig: {...this.#paymentContactConfig},
      gatewayHealth: this.getGatewayHealth(),
      vipPlans: this.#vipPlans.map((v) => ({
        ...v,
        benefits: v.benefits.map((b) => ({...b})),
      })),
      svipLevelBenefits: this.cloneLevelBenefits(),
      membershipTransactions: [...this.#membershipTransactions],
      gifts: [...this.#gifts],
      storeItems: [...this.#storeItems],
      rooms: this.#rooms.map((r) => ({...r, speakers: [...r.speakers]})),
      roomReports: [...this.#roomReports],
      staff: isOwner
        ? this.#staff.map(({passwordHash: _ph, ...safe}) => safe)
        : [],
      announcements: [...this.#announcements],
      appConfig: {...this.#appConfig},
      auditLogs: isOwner ? [...this.#auditLogs] : this.#auditLogs.slice(0, 15),
    };
  }

  // User moderation
  moderateUser(
    actor: AdminSessionInfo,
    userId: string,
    action: 'suspend' | 'ban' | 'restore',
    reason: string,
    suspendHours?: number
  ): {ok: boolean; error?: string} {
    const user = this.#users.find((u) => u.id === userId);
    if (!user) return {ok: false, error: 'User not found.'};
    if (!reason.trim() || reason.trim().length < 4) {
      return {ok: false, error: 'A clear reason (at least 4 characters) is required.'};
    }
    if (action === 'suspend') {
      const hrs = suspendHours && suspendHours > 0 ? suspendHours : 24;
      user.accountStatus = 'suspended';
      user.statusReason = reason.trim();
      user.suspendedUntil = new Date(Date.now() + hrs * 3600 * 1000).toISOString();
      this.appendAudit(actor, 'USER_SUSPENDED', `${user.name} (${user.id})`, `${hrs}h — ${reason.trim()}`, 'warning');
    } else if (action === 'ban') {
      user.accountStatus = 'banned';
      user.statusReason = reason.trim();
      user.suspendedUntil = null;
      this.appendAudit(actor, 'USER_BANNED_PERMANENT', `${user.name} (${user.id})`, reason.trim(), 'critical');
    } else {
      user.accountStatus = 'active';
      user.statusReason = undefined;
      user.suspendedUntil = null;
      this.appendAudit(actor, 'USER_RESTORED', `${user.name} (${user.id})`, reason.trim(), 'info');
    }
    return {ok: true};
  }

  resolveComplaint(
    actor: AdminSessionInfo,
    complaintId: string,
    decision: 'action_taken' | 'dismissed',
    note: string
  ): {ok: boolean; error?: string} {
    const rep = this.#complaints.find((c) => c.id === complaintId);
    if (!rep) return {ok: false, error: 'Report not found.'};
    rep.status = decision;
    rep.resolutionNote = note.trim() || decision;
    this.appendAudit(actor, `COMPLAINT_${decision.toUpperCase()}`, `${rep.targetUserName} (${rep.id})`, rep.resolutionNote, 'info');
    return {ok: true};
  }

  private formatTransactionTimestamp(): string {
    return new Date().toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }

  // Coin & Diamond Balance Management (Server-Verified + Idempotent)
  adjustUserBalance(
    actor: AdminSessionInfo,
    payload: {
      userId: string;
      currency: 'coins' | 'diamonds';
      operation: 'add' | 'deduct';
      amount: number;
      reason: string;
      idempotencyKey: string;
    }
  ): {ok: boolean; statusCode?: number; error?: string; record?: AdminTransactionRecord} {
    if (actor.role !== 'owner' && !actor.permissions.includes('manage_balances')) {
      return {
        ok: false,
        statusCode: 403,
        error: 'Missing required permission: manage_balances',
      };
    }

    const user = this.#users.find((u) => u.id === payload.userId);
    if (!user) {
      return {ok: false, statusCode: 404, error: 'User not found.'};
    }

    if (
      actor.role !== 'owner' &&
      (actor.id === user.id ||
        actor.username.toLowerCase() === user.handle.replace(/^@/, '').toLowerCase())
    ) {
      return {
        ok: false,
        statusCode: 403,
        error: 'Staff accounts cannot modify their own coin or diamond balance.',
      };
    }

    if (payload.currency !== 'coins' && payload.currency !== 'diamonds') {
      return {ok: false, statusCode: 400, error: 'Currency must be coins or diamonds.'};
    }
    if (payload.operation !== 'add' && payload.operation !== 'deduct') {
      return {ok: false, statusCode: 400, error: 'Operation must be add or deduct.'};
    }
    if (!Number.isInteger(payload.amount) || payload.amount <= 0 || payload.amount > 10_000_000) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Amount must be a whole number between 1 and 10,000,000.',
      };
    }

    const cleanReason = payload.reason.trim();
    if (cleanReason.length < 3) {
      return {
        ok: false,
        statusCode: 400,
        error: 'A clear reason (at least 3 characters) is required.',
      };
    }

    const cleanKey = payload.idempotencyKey.trim();
    if (cleanKey.length < 8) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Valid idempotency key is required to prevent duplicate submissions.',
      };
    }
    if (this.#processedIdempotencyKeys.has(cleanKey)) {
      return {
        ok: false,
        statusCode: 409,
        error: 'Duplicate transaction prevented: this request was already processed.',
      };
    }

    const currentBalance =
      payload.currency === 'coins' ? user.coins : user.diamonds;
    if (payload.operation === 'deduct' && currentBalance < payload.amount) {
      return {
        ok: false,
        statusCode: 400,
        error: `Insufficient ${payload.currency} balance. Current balance: ${currentBalance.toLocaleString()}.`,
      };
    }

    const deltaAmount = payload.operation === 'add' ? payload.amount : -payload.amount;
    const balanceAfter = currentBalance + deltaAmount;
    if (payload.currency === 'coins') {
      user.coins = balanceAfter;
    } else {
      user.diamonds = balanceAfter;
    }

    this.#processedIdempotencyKeys.add(cleanKey);

    const record: AdminTransactionRecord = {
      id: `adj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      referenceCode: `ADM-${payload.currency === 'coins' ? 'CN' : 'DM'}-${Math.floor(100000 + Math.random() * 900000)}`,
      kind: payload.operation === 'add' ? 'admin_grant' : 'admin_deduct',
      userId: user.id,
      userName: user.name,
      currency: payload.currency,
      quantity: payload.amount,
      deltaAmount,
      balanceAfter,
      amountUsd: 0,
      amountBdt: 0,
      gateway: 'admin_adjustment',
      status: 'completed',
      isDemo: true,
      createdAt: this.formatTransactionTimestamp(),
      performedById: actor.id,
      performedByName: actor.displayName,
      performedByRole: actor.role,
      reason: cleanReason,
      idempotencyKey: cleanKey,
    };

    this.#transactions.unshift(record);
    this.appendAudit(
      actor,
      payload.operation === 'add' ? 'BALANCE_GRANTED' : 'BALANCE_DEDUCTED',
      `${user.name} (${user.id})`,
      `${deltaAmount > 0 ? '+' : ''}${deltaAmount} ${payload.currency} → Bal ${balanceAfter.toLocaleString()} · ${cleanReason}`,
      payload.operation === 'deduct' || payload.amount >= 5000 ? 'warning' : 'info'
    );

    return {ok: true, record};
  }

  // Package & Payment Management
  upsertPackage(actor: AdminSessionInfo, pkg: CurrencyPackage): {ok: boolean; error?: string} {
    if (!pkg.nameEn.trim() || pkg.quantity <= 0 || pkg.priceBdt <= 0 || pkg.priceUsd <= 0) {
      return {ok: false, error: 'Valid package name, positive quantity, and positive price are required.'};
    }
    const idx = this.#packages.findIndex((p) => p.id === pkg.id);
    if (idx >= 0) {
      this.#packages[idx] = {...pkg};
      this.appendAudit(actor, 'PACKAGE_UPDATED', `${pkg.nameEn} (${pkg.id})`, `Qty ${pkg.quantity} · ৳${pkg.priceBdt} / $${pkg.priceUsd}`, 'warning');
    } else {
      const created = {...pkg, id: `pkg-${Date.now()}`};
      this.#packages.unshift(created);
      this.appendAudit(actor, 'PACKAGE_CREATED', `${created.nameEn} (${created.id})`, `Qty ${created.quantity} · ৳${created.priceBdt}`, 'info');
    }
    return {ok: true};
  }

  togglePackage(actor: AdminSessionInfo, packageId: string): {ok: boolean} {
    const pkg = this.#packages.find((p) => p.id === packageId);
    if (!pkg) return {ok: false};
    pkg.enabled = !pkg.enabled;
    this.appendAudit(actor, pkg.enabled ? 'PACKAGE_ENABLED' : 'PACKAGE_DISABLED', `${pkg.nameEn} (${pkg.id})`, 'Toggled package availability.', 'info');
    return {ok: true};
  }

  deletePackage(
    actor: AdminSessionInfo,
    packageId: string,
    reason: string
  ): {ok: boolean; error?: string} {
    const idx = this.#packages.findIndex((p) => p.id === packageId);
    if (idx < 0) return {ok: false, error: 'Package not found.'};
    const cleanReason = reason.trim();
    if (cleanReason.length < 3) {
      return {ok: false, error: 'A clear reason is required to delete a package.'};
    }
    const [removed] = this.#packages.splice(idx, 1);
    this.appendAudit(
      actor,
      'PACKAGE_DELETED',
      `${removed.nameEn} (${removed.id})`,
      cleanReason,
      'critical'
    );
    return {ok: true};
  }

  submitManualPaymentRequest(payload: {
    userId: string;
    userName: string;
    packageId: string;
    method: 'bkash' | 'nagad';
    senderNumber: string;
    transactionId: string;
  }): {ok: boolean; statusCode?: number; error?: string; request?: ManualPaymentRequest} {
    if (payload.method !== 'bkash' && payload.method !== 'nagad') {
      return {ok: false, statusCode: 400, error: 'Payment method must be bKash or Nagad.'};
    }

    const cleanSender = payload.senderNumber.trim();
    const senderDigits = cleanSender.replace(/\D/g, '');
    if (senderDigits.length < 6 || senderDigits.length > 18) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Please enter a valid sender phone number (at least 6 digits).',
      };
    }

    const cleanTrx = payload.transactionId.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{5,40}$/.test(cleanTrx)) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Please enter a valid Transaction ID (5-40 letters/numbers).',
      };
    }

    const duplicate = this.#manualPaymentRequests.some(
      (r) => r.transactionId.toUpperCase() === cleanTrx && r.status !== 'rejected'
    );
    if (duplicate) {
      return {
        ok: false,
        statusCode: 409,
        error: 'This Transaction ID has already been submitted.',
      };
    }

    const pkg = this.#packages.find((p) => p.id === payload.packageId && p.enabled);
    if (!pkg) {
      return {ok: false, statusCode: 400, error: 'Selected package is unavailable.'};
    }

    const targetNumber =
      payload.method === 'bkash'
        ? this.#paymentContactConfig.bkashPersonalNumber
        : this.#paymentContactConfig.nagadPersonalNumber;

    const totalQty = pkg.quantity + pkg.bonusQuantity;
    const reqRecord: ManualPaymentRequest = {
      id: `mpr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: payload.userId.trim(),
      userName: payload.userName.trim() || 'Sobar Jan User',
      packageId: pkg.id,
      packageNameEn: pkg.nameEn,
      packageNameBn: pkg.nameBn || pkg.nameEn,
      currency: pkg.currency,
      quantity: totalQty,
      amountBdt: pkg.priceBdt,
      amountUsd: pkg.priceUsd,
      method: payload.method,
      targetNumber,
      senderNumber: cleanSender,
      transactionId: cleanTrx,
      status: 'pending_verification',
      createdAt: this.formatTransactionTimestamp(),
    };

    // IMPORTANT: Never credit wallet balance on submission. Owner must verify & approve first.
    this.#manualPaymentRequests.unshift(reqRecord);
    return {ok: true, request: reqRecord};
  }

  reviewManualPaymentRequest(
    actor: AdminSessionInfo,
    requestId: string,
    decision: 'approve' | 'reject',
    note: string
  ): {ok: boolean; statusCode?: number; error?: string} {
    if (actor.role !== 'owner') {
      return {
        ok: false,
        statusCode: 403,
        error: 'Only the Owner Super Admin can approve or reject payment requests.',
      };
    }

    const req = this.#manualPaymentRequests.find((r) => r.id === requestId);
    if (!req) {
      return {ok: false, statusCode: 404, error: 'Payment request not found.'};
    }
    if (req.status !== 'pending_verification') {
      return {
        ok: false,
        statusCode: 409,
        error: `This payment request was already ${req.status}.`,
      };
    }

    const cleanNote = note.trim();
    if (decision === 'reject') {
      if (cleanNote.length < 3) {
        return {
          ok: false,
          statusCode: 400,
          error: 'Please enter a clear rejection reason (at least 3 characters).',
        };
      }
      req.status = 'rejected';
      req.reviewedAt = this.formatTransactionTimestamp();
      req.reviewedBy = actor.displayName;
      req.reviewNote = cleanNote;
      this.appendAudit(
        actor,
        'MANUAL_PAYMENT_REJECTED',
        `${req.userName} (${req.userId}) · TrxID ${req.transactionId}`,
        cleanNote,
        'warning'
      );
      return {ok: true};
    }

    // Approve: atomically credit user's wallet and record verified transaction
    let balanceAfter = req.quantity;
    const targetUser = this.#users.find((u) => u.id === req.userId);
    if (targetUser) {
      if (req.currency === 'coins') {
        targetUser.coins += req.quantity;
        balanceAfter = targetUser.coins;
      } else {
        targetUser.diamonds += req.quantity;
        balanceAfter = targetUser.diamonds;
      }
    } else {
      const existing = this.#extraUserWallets[req.userId] ?? {
        coins: 2450,
        diamonds: 1180,
      };
      if (req.currency === 'coins') {
        existing.coins += req.quantity;
        balanceAfter = existing.coins;
      } else {
        existing.diamonds += req.quantity;
        balanceAfter = existing.diamonds;
      }
      this.#extraUserWallets[req.userId] = existing;
    }

    req.status = 'approved';
    req.reviewedAt = this.formatTransactionTimestamp();
    req.reviewedBy = actor.displayName;
    req.reviewNote = cleanNote || 'Payment verified & approved by Owner';

    const txRecord: AdminTransactionRecord = {
      id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      referenceCode: req.transactionId,
      kind: 'package_purchase',
      userId: req.userId,
      userName: req.userName,
      packageId: req.packageId,
      currency: req.currency,
      quantity: req.quantity,
      deltaAmount: req.quantity,
      balanceAfter,
      amountUsd: req.amountUsd,
      amountBdt: req.amountBdt,
      gateway: req.method === 'bkash' ? 'bkash_personal' : 'nagad_personal',
      status: 'verified_manual',
      isDemo: false,
      createdAt: req.reviewedAt,
      performedById: actor.id,
      performedByName: actor.displayName,
      performedByRole: actor.role,
      reason: `Approved ${req.method.toUpperCase()} Personal TrxID: ${req.transactionId} (from ${req.senderNumber})`,
    };

    this.#transactions.unshift(txRecord);
    this.appendAudit(
      actor,
      'MANUAL_PAYMENT_APPROVED',
      `${req.userName} (${req.userId}) · +${req.quantity} ${req.currency}`,
      `${req.method.toUpperCase()} TrxID ${req.transactionId} · ৳${req.amountBdt}`,
      'critical'
    );

    return {ok: true};
  }

  updatePaymentContactConfig(
    actor: AdminSessionInfo,
    next: PaymentContactConfig
  ): {ok: boolean; statusCode?: number; error?: string} {
    if (actor.role !== 'owner') {
      return {
        ok: false,
        statusCode: 403,
        error: 'Only the Owner Super Admin can update payment and contact numbers.',
      };
    }

    const ownerName = next.ownerName.trim();
    const ownerGmail = next.ownerGmail.trim();
    const bkash = next.bkashPersonalNumber.trim();
    const nagad = next.nagadPersonalNumber.trim();
    const whatsapp = next.whatsappNumber.trim();

    if (ownerName.length < 2) {
      return {ok: false, statusCode: 400, error: 'Owner Name is required.'};
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerGmail)) {
      return {ok: false, statusCode: 400, error: 'Valid Owner Gmail address is required.'};
    }
    for (const [label, phone] of [
      ['bKash Personal', bkash],
      ['Nagad Personal', nagad],
      ['WhatsApp Contact', whatsapp],
    ] as const) {
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 6 || digits.length > 18) {
        return {
          ok: false,
          statusCode: 400,
          error: `Valid ${label} phone number is required.`,
        };
      }
    }

    this.#paymentContactConfig = {
      ownerName,
      ownerGmail,
      bkashPersonalNumber: bkash,
      nagadPersonalNumber: nagad,
      whatsappNumber: whatsapp,
    };

    this.appendAudit(
      actor,
      'PAYMENT_CONTACT_UPDATED',
      `${ownerName} (${ownerGmail})`,
      `bKash: ${bkash} · Nagad: ${nagad} · WhatsApp: ${whatsapp}`,
      'critical'
    );
    return {ok: true};
  }

  verifyDemoPurchase(
    userId: string,
    userName: string,
    packageId: string,
    gateway: 'bkash_demo' | 'nagad_demo' | 'card_demo',
    idempotencyKey?: string
  ): {ok: boolean; statusCode?: number; error?: string; record?: AdminTransactionRecord} {
    if (idempotencyKey) {
      const cleanKey = idempotencyKey.trim();
      if (this.#processedIdempotencyKeys.has(cleanKey)) {
        return {ok: false, statusCode: 409, error: 'Duplicate purchase submission prevented.'};
      }
      this.#processedIdempotencyKeys.add(cleanKey);
    }

    const pkg = this.#packages.find((p) => p.id === packageId && p.enabled);
    if (!pkg) return {ok: false, statusCode: 400, error: 'Package unavailable or disabled by admin.'};
    const totalQty = pkg.quantity + pkg.bonusQuantity;

    const targetUser = this.#users.find((u) => u.id === userId);
    let balanceAfter = totalQty;
    if (targetUser) {
      if (pkg.currency === 'coins') {
        targetUser.coins += totalQty;
        balanceAfter = targetUser.coins;
      } else {
        targetUser.diamonds += totalQty;
        balanceAfter = targetUser.diamonds;
      }
    }

    const record: AdminTransactionRecord = {
      id: `pay-${Date.now()}`,
      referenceCode: `DEMO-${gateway === 'bkash_demo' ? 'BK' : gateway === 'nagad_demo' ? 'NG' : 'CD'}-${Math.floor(1000 + Math.random() * 9000)}`,
      kind: 'package_purchase',
      userId,
      userName,
      packageId: pkg.id,
      currency: pkg.currency,
      quantity: totalQty,
      deltaAmount: totalQty,
      balanceAfter,
      amountUsd: pkg.priceUsd,
      amountBdt: pkg.priceBdt,
      gateway,
      status: 'verified_demo',
      isDemo: true,
      createdAt: this.formatTransactionTimestamp(),
      performedById: userId,
      performedByName:
        gateway === 'bkash_demo'
          ? 'bKash Demo Checkout'
          : gateway === 'nagad_demo'
            ? 'Nagad Demo Checkout'
            : 'Card Demo Checkout',
      performedByRole: 'system',
      reason: `Purchased ${pkg.nameEn} (Demo)`,
      idempotencyKey,
    };
    this.#transactions.unshift(record);
    return {ok: true, record};
  }

  refundTransaction(
    actor: AdminSessionInfo,
    txId: string,
    reason: string
  ): {ok: boolean; error?: string} {
    const tx = this.#transactions.find((t) => t.id === txId);
    if (!tx) return {ok: false, error: 'Transaction not found.'};
    if (tx.kind !== 'package_purchase') {
      return {ok: false, error: 'Only package purchase records can be refunded.'};
    }
    if (tx.status === 'refunded') return {ok: false, error: 'Transaction already refunded.'};
    if (!reason.trim() || reason.trim().length < 4) {
      return {ok: false, error: 'Refund reason is mandatory.'};
    }
    tx.status = 'refunded';
    tx.refundReason = reason.trim();
    tx.refundedBy = actor.displayName;
    const targetUser = this.#users.find((u) => u.id === tx.userId);
    let balanceAfter = 0;
    if (targetUser) {
      if (tx.currency === 'coins') {
        targetUser.coins = Math.max(0, targetUser.coins - tx.quantity);
        balanceAfter = targetUser.coins;
      } else {
        targetUser.diamonds = Math.max(0, targetUser.diamonds - tx.quantity);
        balanceAfter = targetUser.diamonds;
      }
    }

    this.#transactions.unshift({
      id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      referenceCode: `REF-${tx.referenceCode}`,
      kind: 'refund',
      userId: tx.userId,
      userName: tx.userName,
      packageId: tx.packageId,
      currency: tx.currency,
      quantity: tx.quantity,
      deltaAmount: -tx.quantity,
      balanceAfter,
      amountUsd: tx.amountUsd,
      amountBdt: tx.amountBdt,
      gateway: tx.gateway,
      status: 'refunded',
      isDemo: tx.isDemo,
      createdAt: this.formatTransactionTimestamp(),
      performedById: actor.id,
      performedByName: actor.displayName,
      performedByRole: actor.role,
      reason: reason.trim(),
      refundReason: reason.trim(),
      refundedBy: actor.displayName,
    });

    this.appendAudit(actor, 'PAYMENT_REFUNDED', `${tx.referenceCode} (${tx.userName})`, reason.trim(), 'critical');
    return {ok: true};
  }

  // VIP & SVIP Full Control, Levels, Badges, Gifts & Store
  private hasMembershipControl(actor: AdminSessionInfo): boolean {
    return actor.role === 'owner' || actor.permissions.includes('manage_memberships');
  }

  upsertVipPlan(
    actor: AdminSessionInfo,
    rawPlan: Partial<AdminVipPlan>
  ): {ok: boolean; statusCode?: number; error?: string; plan?: AdminVipPlan} {
    if (!this.hasMembershipControl(actor)) {
      return {ok: false, statusCode: 403, error: 'Missing manage_memberships permission.'};
    }
    const titleEn = String(rawPlan.titleEn ?? '').trim();
    const titleBn = String(rawPlan.titleBn ?? '').trim() || titleEn;
    const levelCode: MembershipLevelKey =
      rawPlan.levelCode === 'vip' ||
      rawPlan.levelCode === 'svip1' ||
      rawPlan.levelCode === 'svip2' ||
      rawPlan.levelCode === 'svip3'
        ? rawPlan.levelCode
        : rawPlan.tier === 'vip'
          ? 'vip'
          : 'svip1';
    const tier: Exclude<VipTier, 'none'> = levelCode === 'vip' ? 'vip' : 'svip';
    const priceCoins = Math.round(Number(rawPlan.priceCoins ?? rawPlan.monthlyCoins ?? 0));
    const priceBdt = Math.max(0, Math.round(Number(rawPlan.priceBdt ?? 0)));
    const priceUsd = Math.max(0, Number(Number(rawPlan.priceUsd ?? 0).toFixed(2)));
    const durationDays = Math.round(Number(rawPlan.durationDays ?? 30));
    const xpMultiplier = Number(Number(rawPlan.xpMultiplier ?? 1.25).toFixed(2));
    const monthlyCoins = Math.max(0, Math.round(Number(rawPlan.monthlyCoins ?? priceCoins)));

    if (!titleEn || titleEn.length < 2) {
      return {ok: false, statusCode: 400, error: 'Package title (English) is required.'};
    }
    if (!Number.isFinite(priceCoins) || priceCoins <= 0 || priceCoins > 10000000) {
      return {ok: false, statusCode: 400, error: 'Price in coins must be greater than 0.'};
    }
    if (!Number.isFinite(durationDays) || durationDays < 1 || durationDays > 3650) {
      return {ok: false, statusCode: 400, error: 'Duration must be between 1 and 3650 days.'};
    }
    if (!Number.isFinite(xpMultiplier) || xpMultiplier < 1 || xpMultiplier > 10) {
      return {ok: false, statusCode: 400, error: 'XP multiplier must be between 1.0 and 10.0.'};
    }

    const incomingId = String(rawPlan.id ?? '').trim();
    const existingIdx = incomingId
      ? this.#vipPlans.findIndex((p) => p.id === incomingId)
      : -1;

    const normalizedBenefits: MembershipBenefit[] = Array.isArray(rawPlan.benefits)
      ? rawPlan.benefits
          .filter((b) => b && String(b.titleEn ?? '').trim().length > 0)
          .map((b, i) => ({
            id: String(b.id || `ben-${Date.now()}-${i}`),
            titleEn: String(b.titleEn).trim(),
            titleBn: String(b.titleBn ?? '').trim() || String(b.titleEn).trim(),
            enabled: typeof b.enabled === 'boolean' ? b.enabled : true,
          }))
      : existingIdx >= 0
        ? this.#vipPlans[existingIdx].benefits.map((b) => ({...b}))
        : this.#svipLevelBenefits[levelCode].map((b) => ({...b}));

    const nextPlan: AdminVipPlan = {
      id: existingIdx >= 0 ? this.#vipPlans[existingIdx].id : `vip-pkg-${Date.now()}`,
      tier,
      levelCode,
      titleEn,
      titleBn,
      priceCoins,
      priceBdt,
      priceUsd,
      durationDays,
      monthlyCoins,
      xpMultiplier,
      benefits: normalizedBenefits,
      enabled: typeof rawPlan.enabled === 'boolean' ? rawPlan.enabled : true,
      badgeColor: String(
        rawPlan.badgeColor || (levelCode === 'vip' ? 'pink' : levelCode === 'svip1' ? 'fuchsia' : levelCode === 'svip2' ? 'purple' : 'violet')
      ),
    };

    if (existingIdx >= 0) {
      this.#vipPlans[existingIdx] = nextPlan;
      this.appendAudit(
        actor,
        'VIP_PACKAGE_UPDATED',
        `${nextPlan.titleEn} (${nextPlan.levelCode.toUpperCase()})`,
        `${nextPlan.priceCoins} coins / ৳${nextPlan.priceBdt} · ${nextPlan.durationDays}d · enabled=${nextPlan.enabled}`,
        'warning'
      );
    } else {
      this.#vipPlans.unshift(nextPlan);
      this.appendAudit(
        actor,
        'VIP_PACKAGE_CREATED',
        `${nextPlan.titleEn} (${nextPlan.levelCode.toUpperCase()})`,
        `${nextPlan.priceCoins} coins / ৳${nextPlan.priceBdt} · ${nextPlan.durationDays}d`,
        'warning'
      );
    }
    return {ok: true, plan: nextPlan};
  }

  deleteVipPlan(
    actor: AdminSessionInfo,
    planId: string,
    reason: string
  ): {ok: boolean; statusCode?: number; error?: string} {
    if (actor.role !== 'owner') {
      return {
        ok: false,
        statusCode: 403,
        error: 'Only the Main Super Admin (Owner) can permanently delete VIP/SVIP packages.',
      };
    }
    if (!reason.trim() || reason.trim().length < 3) {
      return {ok: false, statusCode: 400, error: 'Deletion reason (min 3 chars) is required.'};
    }
    const target = this.#vipPlans.find((p) => p.id === planId);
    if (!target) return {ok: false, statusCode: 404, error: 'VIP/SVIP package not found.'};
    this.#vipPlans = this.#vipPlans.filter((p) => p.id !== planId);
    this.appendAudit(
      actor,
      'VIP_PACKAGE_DELETED',
      `${target.titleEn} (${target.id})`,
      reason.trim(),
      'critical'
    );
    return {ok: true};
  }

  upsertMembershipBenefit(
    actor: AdminSessionInfo,
    payload: {
      scope: 'level' | 'plan';
      targetId: string;
      benefit: Partial<MembershipBenefit>;
    }
  ): {ok: boolean; statusCode?: number; error?: string} {
    if (!this.hasMembershipControl(actor)) {
      return {ok: false, statusCode: 403, error: 'Missing manage_memberships permission.'};
    }
    const titleEn = String(payload.benefit?.titleEn ?? '').trim();
    const titleBn = String(payload.benefit?.titleBn ?? '').trim() || titleEn;
    if (!titleEn || titleEn.length < 2) {
      return {ok: false, statusCode: 400, error: 'Benefit title (English) is required.'};
    }
    const enabled =
      typeof payload.benefit?.enabled === 'boolean' ? payload.benefit.enabled : true;

    if (payload.scope === 'level') {
      if (
        payload.targetId !== 'vip' &&
        payload.targetId !== 'svip1' &&
        payload.targetId !== 'svip2' &&
        payload.targetId !== 'svip3'
      ) {
        return {ok: false, statusCode: 400, error: 'Invalid membership level.'};
      }
      const list = this.#svipLevelBenefits[payload.targetId];
      const existingId = String(payload.benefit?.id ?? '').trim();
      const idx = existingId ? list.findIndex((b) => b.id === existingId) : -1;
      const nextBenefit: MembershipBenefit = {
        id: idx >= 0 ? list[idx].id : `ben-${payload.targetId}-${Date.now()}`,
        titleEn,
        titleBn,
        enabled,
      };
      if (idx >= 0) {
        list[idx] = nextBenefit;
      } else {
        list.push(nextBenefit);
        // Sync new level benefit into matching level packages so UI & Store stay aligned
        for (const plan of this.#vipPlans) {
          if (plan.levelCode === payload.targetId && !plan.benefits.some((b) => b.id === nextBenefit.id)) {
            plan.benefits.push({...nextBenefit});
          }
        }
      }
      this.appendAudit(
        actor,
        idx >= 0 ? 'MEMBERSHIP_BENEFIT_UPDATED' : 'MEMBERSHIP_BENEFIT_CREATED',
        `${payload.targetId.toUpperCase()} · ${nextBenefit.titleEn}`,
        `enabled=${nextBenefit.enabled}`,
        'info'
      );
      return {ok: true};
    }

    const plan = this.#vipPlans.find((p) => p.id === payload.targetId);
    if (!plan) return {ok: false, statusCode: 404, error: 'VIP/SVIP package not found.'};
    const existingId = String(payload.benefit?.id ?? '').trim();
    const idx = existingId ? plan.benefits.findIndex((b) => b.id === existingId) : -1;
    const nextBenefit: MembershipBenefit = {
      id: idx >= 0 ? plan.benefits[idx].id : `ben-pkg-${Date.now()}`,
      titleEn,
      titleBn,
      enabled,
    };
    if (idx >= 0) {
      plan.benefits[idx] = nextBenefit;
    } else {
      plan.benefits.push(nextBenefit);
    }
    this.appendAudit(
      actor,
      idx >= 0 ? 'MEMBERSHIP_BENEFIT_UPDATED' : 'MEMBERSHIP_BENEFIT_CREATED',
      `${plan.titleEn} · ${nextBenefit.titleEn}`,
      `enabled=${nextBenefit.enabled}`,
      'info'
    );
    return {ok: true};
  }

  toggleMembershipBenefit(
    actor: AdminSessionInfo,
    payload: {
      scope: 'level' | 'plan';
      targetId: string;
      benefitId: string;
      enabled?: boolean;
    }
  ): {ok: boolean; statusCode?: number; error?: string} {
    if (!this.hasMembershipControl(actor)) {
      return {ok: false, statusCode: 403, error: 'Missing manage_memberships permission.'};
    }

    if (payload.scope === 'level') {
      if (
        payload.targetId !== 'vip' &&
        payload.targetId !== 'svip1' &&
        payload.targetId !== 'svip2' &&
        payload.targetId !== 'svip3'
      ) {
        return {ok: false, statusCode: 400, error: 'Invalid membership level.'};
      }
      const list = this.#svipLevelBenefits[payload.targetId];
      const ben = list.find((b) => b.id === payload.benefitId);
      if (!ben) return {ok: false, statusCode: 404, error: 'Benefit not found.'};
      ben.enabled = typeof payload.enabled === 'boolean' ? payload.enabled : !ben.enabled;
      // Propagate matching benefit ID toggle across packages of that level
      for (const plan of this.#vipPlans) {
        if (plan.levelCode === payload.targetId) {
          const matching = plan.benefits.find((b) => b.id === ben.id);
          if (matching) matching.enabled = ben.enabled;
        }
      }
      this.appendAudit(
        actor,
        ben.enabled ? 'MEMBERSHIP_BENEFIT_ENABLED' : 'MEMBERSHIP_BENEFIT_DISABLED',
        `${payload.targetId.toUpperCase()} · ${ben.titleEn}`,
        `Status changed to ${ben.enabled ? 'Enabled' : 'Disabled'}`,
        'warning'
      );
      return {ok: true};
    }

    const plan = this.#vipPlans.find((p) => p.id === payload.targetId);
    if (!plan) return {ok: false, statusCode: 404, error: 'VIP/SVIP package not found.'};
    const ben = plan.benefits.find((b) => b.id === payload.benefitId);
    if (!ben) return {ok: false, statusCode: 404, error: 'Benefit not found.'};
    ben.enabled = typeof payload.enabled === 'boolean' ? payload.enabled : !ben.enabled;
    this.appendAudit(
      actor,
      ben.enabled ? 'MEMBERSHIP_BENEFIT_ENABLED' : 'MEMBERSHIP_BENEFIT_DISABLED',
      `${plan.titleEn} · ${ben.titleEn}`,
      `Status changed to ${ben.enabled ? 'Enabled' : 'Disabled'}`,
      'warning'
    );
    return {ok: true};
  }

  manageUserMembership(
    actor: AdminSessionInfo,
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
  ): {ok: boolean; statusCode?: number; error?: string} {
    if (!this.hasMembershipControl(actor)) {
      return {ok: false, statusCode: 403, error: 'Missing manage_memberships permission.'};
    }
    const user = this.#users.find((u) => u.id === userId);
    if (!user) return {ok: false, statusCode: 404, error: 'User not found.'};

    if (
      actor.role !== 'owner' &&
      (user.id === actor.id || user.handle.toLowerCase() === `@${actor.username.toLowerCase()}`)
    ) {
      return {
        ok: false,
        statusCode: 403,
        error: 'Non-owner admins cannot modify their own membership status.',
      };
    }

    const reason = String(payload.reason ?? '').trim();
    if (reason.length < 3) {
      return {ok: false, statusCode: 400, error: 'A clear reason (at least 3 characters) is required.'};
    }

    const action = payload.action;
    const selectedPlan = payload.packageId
      ? this.#vipPlans.find((p) => p.id === payload.packageId)
      : undefined;

    if (action === 'grant' || action === 'upgrade' || action === 'downgrade') {
      const targetLevel: MembershipLevelKey =
        selectedPlan?.levelCode ||
        (payload.levelCode === 'vip' ||
        payload.levelCode === 'svip1' ||
        payload.levelCode === 'svip2' ||
        payload.levelCode === 'svip3'
          ? payload.levelCode
          : 'vip');

      const currentRank =
        user.membershipStatus === 'active' ? levelRank(user.vipLevelCode) : 0;
      const nextRank = levelRank(targetLevel);
      if (action === 'upgrade' && currentRank > 0 && nextRank <= currentRank) {
        return {
          ok: false,
          statusCode: 400,
          error: 'Target level must be higher than user current level to upgrade.',
        };
      }
      if (action === 'downgrade' && (currentRank === 0 || nextRank >= currentRank)) {
        return {
          ok: false,
          statusCode: 400,
          error: 'Target level must be lower than user current active level to downgrade.',
        };
      }

      const days = Math.max(
        1,
        Math.min(
          3650,
          Math.round(Number(payload.durationDays ?? selectedPlan?.durationDays ?? 30))
        )
      );
      const nowIso = new Date().toISOString();
      const expIso = new Date(Date.now() + days * 86400000).toISOString();
      const pkgName = selectedPlan?.titleEn || `${defaultLabelForLevel(targetLevel)} (${days} Days)`;

      user.vipTier = tierFromLevelCode(targetLevel);
      user.vipLevelCode = targetLevel;
      user.membershipStatus = 'active';
      user.membershipPackageId = selectedPlan?.id ?? user.membershipPackageId ?? null;
      user.membershipPackageName = pkgName;
      user.membershipStartedAt = nowIso;
      user.membershipExpiresAt = expIso;

      this.#membershipTransactions.unshift({
        id: `mship-tx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        userId: user.id,
        userName: user.name,
        packageId: selectedPlan?.id ?? null,
        packageName: pkgName,
        tier: user.vipTier,
        levelCode: targetLevel,
        action,
        amountCoins: 0,
        amountBdt: 0,
        durationDays: days,
        expiresAt: expIso,
        performedById: actor.id,
        performedByName: actor.displayName,
        performedByRole: actor.role,
        reason,
        createdAt: this.formatTransactionTimestamp(),
      });

      this.appendAudit(
        actor,
        `USER_MEMBERSHIP_${action.toUpperCase()}`,
        `${user.name} (${user.id}) → ${targetLevel.toUpperCase()}`,
        `${days}d until ${expIso.slice(0, 10)} · ${reason}`,
        'warning'
      );
      return {ok: true};
    }

    if (action === 'extend') {
      const extraDays = Math.round(Number(payload.extraDays ?? 0));
      if (!Number.isFinite(extraDays) || extraDays < 1 || extraDays > 3650) {
        return {ok: false, statusCode: 400, error: 'Extension days must be between 1 and 3650.'};
      }
      if (user.vipLevelCode === 'none') {
        return {
          ok: false,
          statusCode: 400,
          error: 'User has no membership level to extend. Grant a membership first.',
        };
      }
      const baseMs =
        user.membershipExpiresAt && !Number.isNaN(Date.parse(user.membershipExpiresAt))
          ? Math.max(Date.now(), Date.parse(user.membershipExpiresAt))
          : Date.now();
      const expIso = new Date(baseMs + extraDays * 86400000).toISOString();
      user.membershipStatus = 'active';
      user.vipTier = tierFromLevelCode(user.vipLevelCode);
      user.membershipExpiresAt = expIso;

      this.#membershipTransactions.unshift({
        id: `mship-tx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        userId: user.id,
        userName: user.name,
        packageId: user.membershipPackageId ?? null,
        packageName: user.membershipPackageName || defaultLabelForLevel(user.vipLevelCode),
        tier: user.vipTier,
        levelCode: user.vipLevelCode,
        action: 'extend',
        amountCoins: 0,
        amountBdt: 0,
        durationDays: extraDays,
        expiresAt: expIso,
        performedById: actor.id,
        performedByName: actor.displayName,
        performedByRole: actor.role,
        reason,
        createdAt: this.formatTransactionTimestamp(),
      });

      this.appendAudit(
        actor,
        'USER_MEMBERSHIP_EXTENDED',
        `${user.name} (${user.id}) · +${extraDays}d`,
        `New expiry ${expIso.slice(0, 10)} · ${reason}`,
        'warning'
      );
      return {ok: true};
    }

    if (action === 'set_expiry') {
      const rawDate = String(payload.customExpiryDate ?? '').trim();
      if (!rawDate) {
        return {ok: false, statusCode: 400, error: 'Custom expiry date is required.'};
      }
      const normalizedInput = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
        ? `${rawDate}T23:59:59.000Z`
        : rawDate;
      const parsedMs = Date.parse(normalizedInput);
      if (Number.isNaN(parsedMs)) {
        return {ok: false, statusCode: 400, error: 'Invalid expiry date format.'};
      }
      if (user.vipLevelCode === 'none') {
        user.vipLevelCode = payload.levelCode || 'vip';
        user.membershipPackageName = defaultLabelForLevel(user.vipLevelCode);
      }
      const expIso = new Date(parsedMs).toISOString();
      const isFuture = parsedMs >= Date.now();
      user.membershipExpiresAt = expIso;
      user.membershipStatus = isFuture ? 'active' : 'expired';
      user.vipTier = isFuture ? tierFromLevelCode(user.vipLevelCode) : 'none';

      this.#membershipTransactions.unshift({
        id: `mship-tx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        userId: user.id,
        userName: user.name,
        packageId: user.membershipPackageId ?? null,
        packageName: user.membershipPackageName || defaultLabelForLevel(user.vipLevelCode),
        tier: user.vipTier,
        levelCode: user.vipLevelCode,
        action: 'expiry_change',
        amountCoins: 0,
        amountBdt: 0,
        durationDays: Math.max(0, Math.round((parsedMs - Date.now()) / 86400000)),
        expiresAt: expIso,
        performedById: actor.id,
        performedByName: actor.displayName,
        performedByRole: actor.role,
        reason,
        createdAt: this.formatTransactionTimestamp(),
      });

      this.appendAudit(
        actor,
        'USER_MEMBERSHIP_EXPIRY_CHANGED',
        `${user.name} (${user.id})`,
        `Expiry set to ${expIso.slice(0, 10)} (${user.membershipStatus}) · ${reason}`,
        'critical'
      );
      return {ok: true};
    }

    if (action === 'cancel') {
      const prevLevel = user.vipLevelCode;
      const prevName = user.membershipPackageName || defaultLabelForLevel(prevLevel);
      user.vipTier = 'none';
      user.vipLevelCode = 'none';
      user.membershipStatus = 'cancelled';
      user.membershipExpiresAt = new Date().toISOString();

      this.#membershipTransactions.unshift({
        id: `mship-tx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        userId: user.id,
        userName: user.name,
        packageId: user.membershipPackageId ?? null,
        packageName: prevName,
        tier: 'none',
        levelCode: prevLevel,
        action: 'cancel',
        amountCoins: 0,
        amountBdt: 0,
        durationDays: 0,
        expiresAt: user.membershipExpiresAt,
        performedById: actor.id,
        performedByName: actor.displayName,
        performedByRole: actor.role,
        reason,
        createdAt: this.formatTransactionTimestamp(),
      });

      this.appendAudit(
        actor,
        'USER_MEMBERSHIP_CANCELLED',
        `${user.name} (${user.id})`,
        `Cancelled ${prevName} · ${reason}`,
        'critical'
      );
      return {ok: true};
    }

    return {ok: false, statusCode: 400, error: 'Invalid membership action.'};
  }

  purchaseOrRenewMembership(
    userId: string,
    userName: string,
    packageId: string,
    idempotencyKey?: string
  ): {
    ok: boolean;
    statusCode?: number;
    error?: string;
    membership?: PublicUserMembershipInfo;
    coinsAfter?: number;
    transaction?: MembershipTransactionRecord;
  } {
    if (idempotencyKey) {
      const cleanKey = idempotencyKey.trim();
      if (this.#processedIdempotencyKeys.has(cleanKey)) {
        return {ok: false, statusCode: 409, error: 'Duplicate membership request prevented.'};
      }
      this.#processedIdempotencyKeys.add(cleanKey);
    }

    const plan = this.#vipPlans.find((p) => p.id === packageId && p.enabled);
    if (!plan) {
      return {ok: false, statusCode: 404, error: 'VIP/SVIP package is unavailable or disabled.'};
    }

    const targetUser = this.#users.find((u) => u.id === userId);
    const currentCoins = targetUser
      ? targetUser.coins
      : this.#extraUserWallets[userId]?.coins ?? 2450;

    if (currentCoins < plan.priceCoins) {
      return {
        ok: false,
        statusCode: 400,
        error: `Insufficient Coins. Need ${plan.priceCoins.toLocaleString()} coins (you have ${currentCoins.toLocaleString()}).`,
      };
    }

    const coinsAfter = currentCoins - plan.priceCoins;
    const prevMembership = targetUser
      ? {
          vipTier: targetUser.vipTier,
          vipLevelCode: targetUser.vipLevelCode,
          membershipStatus: targetUser.membershipStatus,
          membershipExpiresAt: targetUser.membershipExpiresAt,
        }
      : this.#extraUserMemberships[userId];

    const isRenewal = Boolean(
      prevMembership &&
        prevMembership.membershipStatus === 'active' &&
        prevMembership.vipLevelCode === plan.levelCode
    );
    const baseExpiryMs =
      isRenewal &&
      prevMembership?.membershipExpiresAt &&
      !Number.isNaN(Date.parse(prevMembership.membershipExpiresAt))
        ? Math.max(Date.now(), Date.parse(prevMembership.membershipExpiresAt))
        : Date.now();
    const expiresAt = new Date(baseExpiryMs + plan.durationDays * 86400000).toISOString();
    const nowIso = new Date().toISOString();

    if (targetUser) {
      targetUser.coins = coinsAfter;
      targetUser.vipTier = plan.tier;
      targetUser.vipLevelCode = plan.levelCode;
      targetUser.membershipStatus = 'active';
      targetUser.membershipPackageId = plan.id;
      targetUser.membershipPackageName = plan.titleEn;
      if (!isRenewal) targetUser.membershipStartedAt = nowIso;
      targetUser.membershipExpiresAt = expiresAt;
    } else {
      const prevWallet = this.#extraUserWallets[userId] ?? {coins: 2450, diamonds: 1180};
      this.#extraUserWallets[userId] = {...prevWallet, coins: coinsAfter};
      this.#extraUserMemberships[userId] = {
        vipTier: plan.tier,
        vipLevelCode: plan.levelCode,
        membershipStatus: 'active',
        membershipPackageId: plan.id,
        membershipPackageName: plan.titleEn,
        membershipExpiresAt: expiresAt,
      };
    }

    const txRecord: MembershipTransactionRecord = {
      id: `mship-tx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      userId,
      userName: userName.trim() || userId,
      packageId: plan.id,
      packageName: plan.titleEn,
      tier: plan.tier,
      levelCode: plan.levelCode,
      action: isRenewal ? 'renewal' : 'purchase',
      amountCoins: plan.priceCoins,
      amountBdt: plan.priceBdt,
      durationDays: plan.durationDays,
      expiresAt,
      performedById: userId,
      performedByName: userName.trim() || userId,
      performedByRole: 'user',
      reason: isRenewal
        ? `Renewed ${plan.titleEn} (+${plan.durationDays} days)`
        : `Purchased ${plan.titleEn} (${plan.durationDays} days)`,
      createdAt: this.formatTransactionTimestamp(),
    };
    this.#membershipTransactions.unshift(txRecord);

    const membership: PublicUserMembershipInfo = {
      vipTier: plan.tier,
      vipLevelCode: plan.levelCode,
      membershipStatus: 'active',
      membershipPackageId: plan.id,
      membershipPackageName: plan.titleEn,
      membershipExpiresAt: expiresAt,
    };

    return {ok: true, membership, coinsAfter, transaction: txRecord};
  }

  playCasualGameRound(
    userId: string,
    _userName: string,
    gameId: string,
    entryCoinsInput: number,
    choice?: string
  ): {
    ok: boolean;
    statusCode?: number;
    error?: string;
    gameId?: string;
    roundNumber?: number;
    won?: boolean;
    entryCoins?: number;
    rewardCoins?: number;
    netDelta?: number;
    xpEarned?: number;
    coinsAfter?: number;
    outcomeEn?: string;
    outcomeBn?: string;
  } {
    const VALID_GAMES = new Set([
      'delicious',
      'fisher',
      'fruit-carnival',
      'sultans-grace',
      'crazy-football',
      'lucky-spin',
      'bubble-shooter',
      'treasure-hunt',
    ]);
    if (!VALID_GAMES.has(gameId)) {
      return {ok: false, statusCode: 400, error: 'Invalid game selected.'};
    }

    const entryCoins = Math.round(Number(entryCoinsInput));
    if (
      !Number.isFinite(entryCoins) ||
      (entryCoins !== 0 && entryCoins !== 10 && entryCoins !== 25 && entryCoins !== 50)
    ) {
      return {ok: false, statusCode: 400, error: 'Entry must be 0 (Free), 10, 25, or 50 coins.'};
    }

    const targetUser = this.#users.find((u) => u.id === userId);
    const currentCoins = targetUser
      ? targetUser.coins
      : this.#extraUserWallets[userId]?.coins ?? 2450;

    if (currentCoins < entryCoins) {
      return {
        ok: false,
        statusCode: 400,
        error: `Insufficient coins. Need ${entryCoins} coins.`,
      };
    }

    const now = Date.now();
    const lastPlayAt = this.#lastGamePlayAtByUser[userId] ?? 0;
    if (now - lastPlayAt < 200) {
      return {
        ok: false,
        statusCode: 429,
        error: 'Please wait a moment before starting the next round.',
      };
    }
    this.#lastGamePlayAtByUser[userId] = now;

    if (!this.#gameRoundsByUser[userId]) {
      this.#gameRoundsByUser[userId] = {};
    }
    const nextRound = (this.#gameRoundsByUser[userId][gameId] ?? 0) + 1;
    this.#gameRoundsByUser[userId][gameId] = nextRound;

    const roll = crypto.randomInt(0, 100);
    let won = false;
    let rewardCoins = 0;
    let xpEarned = 10;

    if (entryCoins === 0) {
      won = roll < 70;
      rewardCoins = won ? [5, 10, 15, 20][crypto.randomInt(0, 4)] : 0;
      xpEarned = won ? 25 : 10;
    } else {
      won = roll < 54;
      if (won) {
        const multiplier = roll < 8 ? 3 : roll < 26 ? 2 : 1.5;
        rewardCoins = Math.round(entryCoins * multiplier);
        xpEarned = 40;
      } else {
        xpEarned = 15;
      }
    }

    const netDelta = rewardCoins - entryCoins;
    const coinsAfter = Math.max(0, currentCoins + netDelta);

    if (targetUser) {
      targetUser.coins = coinsAfter;
    } else {
      const prevWallet = this.#extraUserWallets[userId] ?? {coins: 2450, diamonds: 1180};
      this.#extraUserWallets[userId] = {...prevWallet, coins: coinsAfter};
    }

    const choiceTag = choice ? ` (${choice})` : '';
    const outcomeEn = won
      ? `Round #${nextRound}${choiceTag} Victory! +${rewardCoins} Demo Coins earned.`
      : `Round #${nextRound}${choiceTag} completed. +${xpEarned} XP gained — try again!`;
    const outcomeBn = won
      ? `রাউন্ড #${nextRound}${choiceTag} জয়! +${rewardCoins} ডেমো কয়েন যোগ হয়েছে।`
      : `রাউন্ড #${nextRound}${choiceTag} সম্পন্ন হয়েছে। +${xpEarned} XP অর্জিত — আবার চেষ্টা করুন!`;

    return {
      ok: true,
      gameId,
      roundNumber: nextRound,
      won,
      entryCoins,
      rewardCoins,
      netDelta,
      xpEarned,
      coinsAfter,
      outcomeEn,
      outcomeBn,
    };
  }

  updateVipPlan(actor: AdminSessionInfo, plan: AdminVipPlan): {ok: boolean; error?: string} {
    const res = this.upsertVipPlan(actor, plan);
    return {ok: res.ok, error: res.error};
  }

  updateUserRewards(
    actor: AdminSessionInfo,
    userId: string,
    updates: {
      level: number;
      xp: number;
      vipTier: AdminUserRecord['vipTier'];
      grantBadgeId?: string;
      revokeBadgeId?: string;
    }
  ): {ok: boolean; error?: string} {
    const user = this.#users.find((u) => u.id === userId);
    if (!user) return {ok: false, error: 'User not found.'};
    user.level = Math.max(1, Math.min(200, Math.round(updates.level)));
    user.xp = Math.max(0, Math.round(updates.xp));
    if (updates.vipTier === 'none') {
      user.vipTier = 'none';
      user.vipLevelCode = 'none';
      user.membershipStatus = 'none';
      user.membershipExpiresAt = null;
    } else if (updates.vipTier !== user.vipTier) {
      user.vipTier = updates.vipTier;
      user.vipLevelCode = updates.vipTier === 'vip' ? 'vip' : 'svip1';
      user.membershipStatus = 'active';
      if (!user.membershipExpiresAt) {
        user.membershipExpiresAt = offsetIsoDays(30);
      }
    }
    if (updates.grantBadgeId) {
      const badge = SEED_BADGES.find((b) => b.id === updates.grantBadgeId);
      if (badge && !user.badges.some((b) => b.id === badge.id)) {
        user.badges.push(badge);
      }
    }
    if (updates.revokeBadgeId) {
      user.badges = user.badges.filter((b) => b.id !== updates.revokeBadgeId);
    }
    this.appendAudit(actor, 'USER_REWARDS_UPDATED', `${user.name} (${user.id})`, `Lv.${user.level} · VIP=${user.vipTier}`, 'warning');
    return {ok: true};
  }

  upsertGift(actor: AdminSessionInfo, gift: VirtualGift): {ok: boolean; error?: string} {
    if (!gift.nameEn.trim() || gift.coinCost <= 0) {
      return {ok: false, error: 'Gift name and positive coin cost required.'};
    }
    const idx = this.#gifts.findIndex((g) => g.id === gift.id);
    if (idx >= 0) {
      this.#gifts[idx] = {...gift};
      this.appendAudit(actor, 'GIFT_UPDATED', gift.nameEn, `${gift.coinCost} coins`, 'info');
    } else {
      this.#gifts.unshift({...gift, id: `gift-${Date.now()}`});
      this.appendAudit(actor, 'GIFT_CREATED', gift.nameEn, `${gift.coinCost} coins`, 'info');
    }
    return {ok: true};
  }

  upsertStoreItem(actor: AdminSessionInfo, item: StoreItem): {ok: boolean; error?: string} {
    if (!item.nameEn.trim() || item.priceCoins <= 0) {
      return {ok: false, error: 'Store item name and positive coin price required.'};
    }
    const idx = this.#storeItems.findIndex((s) => s.id === item.id);
    if (idx >= 0) {
      this.#storeItems[idx] = {...item};
      this.appendAudit(actor, 'STORE_ITEM_UPDATED', item.nameEn, `${item.priceCoins} coins`, 'info');
    } else {
      this.#storeItems.unshift({...item, id: `item-${Date.now()}`});
      this.appendAudit(actor, 'STORE_ITEM_CREATED', item.nameEn, `${item.priceCoins} coins`, 'info');
    }
    return {ok: true};
  }

  // Live Rooms & Reports
  removeSpeakerFromRoom(
    actor: AdminSessionInfo,
    roomId: string,
    userId: string,
    reason: string
  ): {ok: boolean; error?: string} {
    const room = this.#rooms.find((r) => r.id === roomId);
    if (!room) return {ok: false, error: 'Room not found.'};
    room.speakers = room.speakers.filter((s) => s.userId !== userId);
    this.appendAudit(actor, 'ROOM_SPEAKER_REMOVED', `${room.titleEn} · ${userId}`, reason || 'Moderator removal', 'warning');
    return {ok: true};
  }

  moderateRoom(
    actor: AdminSessionInfo,
    roomId: string,
    action: 'close' | 'reopen' | 'suspend_host',
    reason: string
  ): {ok: boolean; error?: string} {
    const room = this.#rooms.find((r) => r.id === roomId);
    if (!room) return {ok: false, error: 'Room not found.'};
    if (!reason.trim()) return {ok: false, error: 'Reason is required.'};

    if (action === 'close') {
      room.status = 'closed_by_admin';
      this.appendAudit(actor, 'ROOM_CLOSED', room.titleEn, reason.trim(), 'warning');
    } else if (action === 'reopen') {
      room.status = 'live';
      room.hostSuspended = false;
      this.appendAudit(actor, 'ROOM_REOPENED', room.titleEn, reason.trim(), 'info');
    } else {
      room.status = 'closed_by_admin';
      room.hostSuspended = true;
      const host = this.#users.find((u) => u.id === room.hostId);
      if (host) {
        host.accountStatus = 'suspended';
        host.statusReason = reason.trim();
      }
      this.appendAudit(actor, 'ROOM_HOST_SUSPENDED', `${room.hostName} (${room.titleEn})`, reason.trim(), 'critical');
    }
    return {ok: true};
  }

  resolveRoomReport(
    actor: AdminSessionInfo,
    reportId: string,
    status: RoomReportRecord['status']
  ): {ok: boolean} {
    const rep = this.#roomReports.find((r) => r.id === reportId);
    if (!rep) return {ok: false};
    rep.status = status;
    this.appendAudit(actor, 'ROOM_REPORT_RESOLVED', `${rep.roomTitle} (${rep.id})`, `Status: ${status}`, 'info');
    return {ok: true};
  }

  // Owner-Only Staff Management
  createStaffMember(
    actor: AdminSessionInfo,
    payload: {
      username: string;
      displayName: string;
      role: Exclude<AdminRole, 'owner'>;
      password: string;
      permissions: AdminPermission[];
    }
  ): {ok: boolean; error?: string} {
    const cleanUser = payload.username.trim().toLowerCase();
    if (cleanUser.length < 3 || payload.password.length < 6) {
      return {ok: false, error: 'Username (min 3 chars) and password (min 6 chars) are required.'};
    }
    if (cleanUser === 'owner' || this.#staff.some((s) => s.username.toLowerCase() === cleanUser)) {
      return {ok: false, error: 'Username already exists.'};
    }
    const created: StoredStaffRecord = {
      id: `staff-${Date.now()}`,
      username: cleanUser,
      displayName: payload.displayName.trim() || cleanUser,
      role: payload.role,
      permissions: payload.permissions,
      active: true,
      createdAt: new Date().toISOString().slice(0, 10),
      lastLoginAt: null,
      passwordHash: hashPasswordScrypt(payload.password),
    };
    this.#staff.unshift(created);
    this.appendAudit(actor, 'STAFF_CREATED', `${created.username} (${created.role})`, `Permissions: ${created.permissions.join(', ')}`, 'critical');
    return {ok: true};
  }

  updateStaffPermissions(
    actor: AdminSessionInfo,
    staffId: string,
    permissions: AdminPermission[],
    active: boolean
  ): {ok: boolean; error?: string} {
    const member = this.#staff.find((s) => s.id === staffId);
    if (!member) return {ok: false, error: 'Staff member not found.'};
    member.permissions = [...permissions];
    member.active = active;
    this.appendAudit(
      actor,
      'STAFF_PERMISSIONS_UPDATED',
      `${member.username} (${member.role})`,
      `Active=${active} · Perms=${permissions.join(', ')}`,
      'critical'
    );
    return {ok: true};
  }

  // Announcements & App Config
  createAnnouncement(
    actor: AdminSessionInfo,
    ann: Omit<AppAnnouncement, 'id' | 'createdAt' | 'createdBy'>
  ): {ok: boolean; error?: string} {
    if (!ann.titleEn.trim() || !ann.bodyEn.trim()) {
      return {ok: false, error: 'Announcement title and body are required.'};
    }
    const created: AppAnnouncement = {
      ...ann,
      id: `ann-${Date.now()}`,
      createdAt: 'Just now',
      createdBy: actor.displayName,
    };
    this.#announcements.unshift(created);
    this.appendAudit(actor, 'ANNOUNCEMENT_PUBLISHED', created.titleEn, `Audience: ${created.audience}`, 'info');
    return {ok: true};
  }

  toggleAnnouncement(actor: AdminSessionInfo, annId: string): {ok: boolean} {
    const ann = this.#announcements.find((a) => a.id === annId);
    if (!ann) return {ok: false};
    ann.active = !ann.active;
    this.appendAudit(actor, ann.active ? 'ANNOUNCEMENT_ENABLED' : 'ANNOUNCEMENT_DISABLED', ann.titleEn, 'Toggled visibility.', 'info');
    return {ok: true};
  }

  updateAppConfig(actor: AdminSessionInfo, next: AppPlatformConfig): {ok: boolean} {
    this.#appConfig = {...next};
    this.appendAudit(
      actor,
      'APP_CONFIG_UPDATED',
      'Platform Settings',
      `DefaultLang=${next.defaultLanguage}, Maintenance=${next.maintenanceMode}`,
      'warning'
    );
    return {ok: true};
  }
}

export const adminStore = new ServerAdminStore();
