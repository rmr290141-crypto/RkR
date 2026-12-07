import {
  StoreItem,
  TransactionType,
  VipTier,
  VirtualGift,
  WalletSnapshot,
  WalletTransaction,
} from '../types/app';

/**
 * Future Backend & Real-Time Architecture Contracts
 * --------------------------------------------------
 * This module defines the boundary between the UI and future production services:
 * 1. AuthService -> JWT / OAuth2 / Passkey session endpoints (/api/v1/auth/*)
 * 2. WalletLedgerService -> Server-authoritative double-entry ledger (/api/v1/wallet/*)
 * 3. RtcSignalingService -> WebSocket + WebRTC SFU (LiveKit / Agora / Mediasoup)
 *
 * Security Invariant:
 * Clients NEVER directly overwrite `coins` or `diamonds`. All mutations flow through
 * validated ledger intents that return frozen snapshots and immutable audit records.
 */

export interface AuthServiceContract {
  mode: 'demo_preview' | 'production_jwt';
  login(identifier: string, _password?: string): Promise<{userId: string; isDemo: boolean}>;
  register(name: string, identifier: string, country: string): Promise<{userId: string; isDemo: boolean}>;
}

export interface RtcSignalingContract {
  transport: 'not_connected_preview' | 'wss_webrtc_sfu';
  supportedFeatures: Array<'voice_rooms' | 'audio_calls' | 'video_calls'>;
  prepareRoomToken(roomId: string, userId: string): {
    roomId: string;
    userId: string;
    iceServersConfigured: boolean;
    status: 'architecture_ready';
  };
}

export interface LedgerMutationResult {
  ok: boolean;
  errorCode?: 'INSUFFICIENT_COINS' | 'INSUFFICIENT_DIAMONDS' | 'INVALID_AMOUNT';
  snapshot: WalletSnapshot;
  transaction?: WalletTransaction;
}

/**
 * Server-style encapsulated demo ledger.
 * Private internal state cannot be mutated by external UI components.
 */
export class DemoWalletLedger {
  #coins: number;
  #diamonds: number;
  #lifetimeDiamondsEarned: number;
  #transactions: WalletTransaction[];

  constructor(
    initialCoins: number,
    initialDiamonds: number,
    lifetimeDiamonds: number,
    initialTransactions: WalletTransaction[]
  ) {
    this.#coins = initialCoins;
    this.#diamonds = initialDiamonds;
    this.#lifetimeDiamondsEarned = lifetimeDiamonds;
    this.#transactions = [...initialTransactions];
  }

  getSnapshot(): WalletSnapshot {
    return Object.freeze({
      coins: this.#coins,
      diamonds: this.#diamonds,
      lifetimeDiamondsEarned: this.#lifetimeDiamondsEarned,
      isServerVerified: false,
      lastSyncedAt: new Date().toISOString(),
    });
  }

  getTransactions(): readonly WalletTransaction[] {
    return [...this.#transactions];
  }

  /**
   * Synchronize wallet balances exclusively from a verified server bootstrap snapshot.
   */
  syncServerWalletSnapshot(coins: number, diamonds: number): void {
    if (!Number.isInteger(coins) || coins < 0 || !Number.isInteger(diamonds) || diamonds < 0) {
      return;
    }
    this.#coins = coins;
    this.#diamonds = diamonds;
  }

  private recordTx(
    type: TransactionType,
    currency: 'coins' | 'diamonds',
    amount: number,
    titleEn: string,
    titleBn: string,
    counterparty?: string
  ): WalletTransaction {
    const tx: WalletTransaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      currency,
      amount,
      titleEn,
      titleBn,
      counterparty,
      timestamp: 'Just now',
      isDemo: true,
      referenceCode: `DEMO-${Math.floor(100000 + Math.random() * 900000)}`,
    };
    this.#transactions = [tx, ...this.#transactions];
    return tx;
  }

  applyMockTopUp(packCoins: number, methodLabel: string): LedgerMutationResult {
    if (!Number.isInteger(packCoins) || packCoins <= 0 || packCoins > 50000) {
      return {ok: false, errorCode: 'INVALID_AMOUNT', snapshot: this.getSnapshot()};
    }
    this.#coins += packCoins;
    const tx = this.recordTx(
      'demo_topup',
      'coins',
      packCoins,
      `Mock Top-Up (${methodLabel})`,
      `ডেমো টপ-আপ (${methodLabel})`
    );
    return {ok: true, snapshot: this.getSnapshot(), transaction: tx};
  }

  sendGift(gift: VirtualGift, recipientName: string): LedgerMutationResult {
    if (this.#coins < gift.coinCost) {
      return {ok: false, errorCode: 'INSUFFICIENT_COINS', snapshot: this.getSnapshot()};
    }
    this.#coins -= gift.coinCost;
    const tx = this.recordTx(
      'gift_sent',
      'coins',
      -gift.coinCost,
      `Sent ${gift.nameEn} to ${recipientName}`,
      `${recipientName}-কে ${gift.nameBn} গিফট পাঠানো হয়েছে`,
      recipientName
    );
    return {ok: true, snapshot: this.getSnapshot(), transaction: tx};
  }

  simulateIncomingGift(gift: VirtualGift, senderName: string): LedgerMutationResult {
    this.#diamonds += gift.diamondYield;
    this.#lifetimeDiamondsEarned += gift.diamondYield;
    const tx = this.recordTx(
      'gift_received',
      'diamonds',
      gift.diamondYield,
      `Received ${gift.nameEn} from ${senderName}`,
      `${senderName} থেকে ${gift.nameBn} গিফট প্রাপ্তি`,
      senderName
    );
    return {ok: true, snapshot: this.getSnapshot(), transaction: tx};
  }

  purchaseStoreItem(item: StoreItem): LedgerMutationResult {
    if (this.#coins < item.priceCoins) {
      return {ok: false, errorCode: 'INSUFFICIENT_COINS', snapshot: this.getSnapshot()};
    }
    this.#coins -= item.priceCoins;
    const tx = this.recordTx(
      'store_purchase',
      'coins',
      -item.priceCoins,
      `Store Item: ${item.nameEn}`,
      `স্টোর আইটেম: ${item.nameBn}`
    );
    return {ok: true, snapshot: this.getSnapshot(), transaction: tx};
  }

  activateVipDemo(tier: Exclude<VipTier, 'none'>, costCoins: number): LedgerMutationResult {
    if (this.#coins < costCoins) {
      return {ok: false, errorCode: 'INSUFFICIENT_COINS', snapshot: this.getSnapshot()};
    }
    this.#coins -= costCoins;
    const label = tier === 'svip' ? 'SVIP Royal' : 'VIP Gold';
    const tx = this.recordTx(
      'vip_upgrade',
      'coins',
      -costCoins,
      `${label} Demo Activation`,
      `${label} ডেমো সক্রিয়করণ`
    );
    return {ok: true, snapshot: this.getSnapshot(), transaction: tx};
  }

  exchangeDiamondsToCoins(diamondAmount: number): LedgerMutationResult {
    if (diamondAmount <= 0 || this.#diamonds < diamondAmount) {
      return {ok: false, errorCode: 'INSUFFICIENT_DIAMONDS', snapshot: this.getSnapshot()};
    }
    const coinYield = Math.floor(diamondAmount * 0.8);
    this.#diamonds -= diamondAmount;
    this.#coins += coinYield;
    const tx = this.recordTx(
      'diamond_exchange',
      'coins',
      coinYield,
      `Exchanged ${diamondAmount} Diamonds → ${coinYield} Coins`,
      `${diamondAmount} ডায়মন্ড → ${coinYield} কয়েন রূপান্তর`
    );
    return {ok: true, snapshot: this.getSnapshot(), transaction: tx};
  }
}

export const rtcSignalingPreview: RtcSignalingContract = {
  transport: 'not_connected_preview',
  supportedFeatures: ['voice_rooms', 'audio_calls', 'video_calls'],
  prepareRoomToken(roomId: string, userId: string) {
    return {
      roomId,
      userId,
      iceServersConfigured: false,
      status: 'architecture_ready',
    };
  },
};
