export type Language = 'en' | 'bn';

export type MainTab = 'home' | 'messages' | 'rooms' | 'profile';

export type SubView =
  | null
  | 'wallet'
  | 'store'
  | 'vip'
  | 'games'
  | 'earnings'
  | 'notifications'
  | 'settings';

export type VipTier = 'none' | 'vip' | 'svip';

export type MembershipLevelCode = 'none' | 'vip' | 'svip1' | 'svip2' | 'svip3';

export type MembershipStatus = 'none' | 'active' | 'expired' | 'cancelled';

export type RelationshipKind = 'followers' | 'following' | 'visitors' | 'friends' | 'family';

export type FamilyRole = 'Sister' | 'Brother' | 'Bestie' | 'Cousin' | 'Mentor';

export interface BadgeItem {
  id: string;
  nameEn: string;
  nameBn: string;
  kind: 'badge' | 'medal' | 'crown';
  descriptionEn: string;
  descriptionBn: string;
  unlockedAt: string;
  rarity: 'common' | 'rare' | 'royal';
}

export interface StoreItem {
  id: string;
  nameEn: string;
  nameBn: string;
  category: 'frame' | 'entrance' | 'mic_ring' | 'bubble';
  priceCoins: number;
  previewColor: string;
  descriptionEn: string;
  descriptionBn: string;
}

export interface UserProfile {
  id: string; // Immutable server-style ID e.g. SJ-849201
  name: string;
  handle: string;
  country: string;
  countryCode: string;
  avatarUrl?: string;
  initials: string;
  avatarTint: string;
  bio: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  vipTier: VipTier;
  vipLevelCode?: MembershipLevelCode;
  membershipStatus?: MembershipStatus;
  membershipPackageName?: string | null;
  membershipExpiresAt?: string | null;
  equippedFrameId: string | null;
  equippedMicRingId: string | null;
  followersCount: number;
  followingCount: number;
  visitorsCount: number;
  friendsCount: number;
  familyCount: number;
  badges: BadgeItem[];
  ownedItemIds: string[];
  isOnline: boolean;
  familyRole?: FamilyRole;
  visitedAt?: string;
}

export interface VirtualGift {
  id: string;
  nameEn: string;
  nameBn: string;
  coinCost: number;
  diamondYield: number;
  tier: 'classic' | 'premium' | 'royal';
  artType:
    | 'rose'
    | 'lantern'
    | 'crown'
    | 'heart'
    | 'mic'
    | 'lotus'
    | 'star'
    | 'moon';
}

export type TransactionType =
  | 'demo_topup'
  | 'gift_sent'
  | 'gift_received'
  | 'store_purchase'
  | 'vip_upgrade'
  | 'diamond_exchange';

export interface WalletTransaction {
  id: string;
  type: TransactionType;
  currency: 'coins' | 'diamonds';
  amount: number; // positive credit, negative debit
  titleEn: string;
  titleBn: string;
  counterparty?: string;
  timestamp: string;
  isDemo: true;
  referenceCode: string;
}

/**
 * WalletState is intentionally encapsulated behind WalletLedgerService.
 * UI components receive a frozen snapshot and cannot mutate balances directly.
 */
export interface WalletSnapshot {
  readonly coins: number;
  readonly diamonds: number;
  readonly lifetimeDiamondsEarned: number;
  readonly isServerVerified: false; // Explicitly false until backend ledger is connected
  readonly lastSyncedAt: string;
}

export interface VoiceSeat {
  seatNumber: number;
  user: UserProfile | null;
  isHost: boolean;
  isMuted: boolean;
  isLocked: boolean;
  isSpeaking: boolean;
}

export interface RoomChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
  kind: 'chat' | 'gift' | 'system';
  giftId?: string;
}

export interface VoiceRoom {
  id: string;
  titleEn: string;
  titleBn: string;
  category: 'Music' | 'Chat' | 'International' | 'Poetry';
  languageTag: string;
  coverUrl?: string;
  hostId: string;
  listenerCount: number;
  seats: VoiceSeat[];
  messages: RoomChatMessage[];
  rtcState: 'idle' | 'ready_for_signaling';
}

export interface SocialPost {
  id: string;
  authorId: string;
  content: string;
  location: string;
  createdAt: string;
  likesCount: number;
  commentsCount: number;
  giftsReceivedCount: number;
  likedByMe: boolean;
  topic: string;
}

export interface DirectMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
  giftId?: string;
}

export interface ConversationThread {
  id: string;
  peerId: string;
  category: 'friends' | 'family' | 'requests';
  unreadCount: number;
  lastActive: string;
  messages: DirectMessage[];
}

export interface AppNotification {
  id: string;
  kind: 'gift' | 'follow' | 'visitor' | 'system';
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  timestamp: string;
  read: boolean;
  actorId?: string;
}

export interface SecuritySettings {
  twoFactorPreview: boolean;
  allowMessagesFrom: 'everyone' | 'friends' | 'family';
  showVisitorHistory: boolean;
  showOnlineStatus: boolean;
  pushNotifications: boolean;
  giftSoundEffects: boolean;
}
