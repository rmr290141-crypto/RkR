/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  AppNotification,
  ConversationThread,
  Language,
  MainTab,
  SecuritySettings,
  SocialPost,
  StoreItem,
  SubView,
  UserProfile,
  VirtualGift,
  VoiceRoom,
  WalletSnapshot,
  WalletTransaction,
} from './types/app';
import type {
  AdminSessionInfo,
  PublicBootstrapData,
} from './types/admin';
import {
  COMMUNITY_USERS,
  INITIAL_CURRENT_USER,
  INITIAL_NOTIFICATIONS,
  INITIAL_POSTS,
  INITIAL_SECURITY_SETTINGS,
  INITIAL_THREADS,
  INITIAL_TRANSACTIONS,
  INITIAL_VOICE_ROOMS,
  VIRTUAL_GIFTS,
} from './data/demoData';
import {DemoWalletLedger} from './services/apiContract';
import {adminApi} from './services/adminApi';
import {AppShell} from './components/layout/AppShell';
import {AuthScreen} from './components/screens/AuthScreen';
import {HomeScreen} from './components/screens/HomeScreen';
import {LiveRoomsScreen} from './components/screens/LiveRoomsScreen';
import {VoiceRoomStage} from './components/screens/VoiceRoomStage';
import {MessagesScreen} from './components/screens/MessagesScreen';
import {ProfileScreen} from './components/screens/ProfileScreen';
import {WalletScreen} from './components/screens/WalletScreen';
import {StoreScreen} from './components/screens/StoreScreen';
import {VipScreen} from './components/screens/VipScreen';
import {EarningsScreen} from './components/screens/EarningsScreen';
import {NotificationsScreen} from './components/screens/NotificationsScreen';
import {SettingsScreen} from './components/screens/SettingsScreen';
import {GameLobbyScreen, type GameRoundOutcome} from './components/screens/GameLobbyScreen';
import {GiftSheet} from './components/modals/GiftSheet';
import {CallPreviewModal} from './components/modals/CallPreviewModal';
import {BottomSheet} from './components/ui/BottomSheet';
import {Avatar} from './components/ui/Avatar';
import {loadSavedProfilePhoto} from './components/ui/ProfilePhotoPicker';
import {AdminAuthScreen} from './components/admin/AdminAuthScreen';
import {AdminDashboard} from './components/admin/AdminDashboard';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminPortalOpen, setAdminPortalOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminSession, setAdminSession] = useState<AdminSessionInfo | null>(null);
  const [publicBootstrap, setPublicBootstrap] =
    useState<PublicBootstrapData | null>(null);
  const [language, setLanguage] = useState<Language>('en');
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [activeSubView, setActiveSubView] = useState<SubView>(null);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<UserProfile>(() => ({
    ...INITIAL_CURRENT_USER,
    avatarUrl: loadSavedProfilePhoto() ?? INITIAL_CURRENT_USER.avatarUrl,
  }));
  const [users] = useState<UserProfile[]>(COMMUNITY_USERS);
  const [followedIds, setFollowedIds] = useState<string[]>([
    'SJ-204118',
    'SJ-551904',
    'SJ-908341',
  ]);
  const [rooms, setRooms] = useState<VoiceRoom[]>(INITIAL_VOICE_ROOMS);
  const [posts, setPosts] = useState<SocialPost[]>(INITIAL_POSTS);
  const [threads, setThreads] = useState<ConversationThread[]>(INITIAL_THREADS);
  const [notifications, setNotifications] =
    useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings>(
    INITIAL_SECURITY_SETTINGS
  );

  // Encapsulated Demo Wallet Ledger (read-only snapshot exposed to UI)
  const ledgerRef = useRef(
    new DemoWalletLedger(2450, 1180, 4320, INITIAL_TRANSACTIONS)
  );
  const [wallet, setWallet] = useState<WalletSnapshot>(() =>
    ledgerRef.current.getSnapshot()
  );
  const [transactions, setTransactions] = useState<readonly WalletTransaction[]>(
    () => ledgerRef.current.getTransactions()
  );

  // Modals & Toasts
  const [giftModalState, setGiftModalState] = useState<{
    open: boolean;
    recipients: UserProfile[];
    defaultRecipientId?: string;
  }>({open: false, recipients: []});

  const [callPreview, setCallPreview] = useState<{
    open: boolean;
    mode: 'audio' | 'video';
    peer: UserProfile | null;
  }>({open: false, mode: 'audio', peer: null});

  const [inspectedUser, setInspectedUser] = useState<UserProfile | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);

  const syncLedger = useCallback(() => {
    setWallet(ledgerRef.current.getSnapshot());
    setTransactions(ledgerRef.current.getTransactions());
  }, []);

  const refreshBootstrap = useCallback(() => {
    adminApi
      .getPublicBootstrap()
      .then((data) => {
        setPublicBootstrap(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  useEffect(() => {
    const serverWallet = publicBootstrap?.userWallets?.[currentUser.id];
    if (serverWallet) {
      ledgerRef.current.syncServerWalletSnapshot(
        serverWallet.coins,
        serverWallet.diamonds
      );
      syncLedger();
    }
    const serverMembership = publicBootstrap?.userMemberships?.[currentUser.id];
    if (serverMembership) {
      setCurrentUser((prev) => {
        if (
          prev.vipTier === serverMembership.vipTier &&
          prev.vipLevelCode === serverMembership.vipLevelCode &&
          prev.membershipStatus === serverMembership.membershipStatus &&
          prev.membershipPackageName === serverMembership.membershipPackageName &&
          prev.membershipExpiresAt === serverMembership.membershipExpiresAt
        ) {
          return prev;
        }
        return {
          ...prev,
          vipTier: serverMembership.vipTier,
          vipLevelCode: serverMembership.vipLevelCode,
          membershipStatus: serverMembership.membershipStatus,
          membershipPackageName: serverMembership.membershipPackageName,
          membershipExpiresAt: serverMembership.membershipExpiresAt,
        };
      });
    }
  }, [publicBootstrap, currentUser.id, syncLedger]);

  const handleSubmitManualPayment = async (payload: {
    packageId: string;
    method: 'bkash' | 'nagad';
    senderNumber: string;
    transactionId: string;
  }) => {
    const res = await adminApi.submitManualPaymentRequest({
      userId: currentUser.id,
      userName: currentUser.name,
      packageId: payload.packageId,
      method: payload.method,
      senderNumber: payload.senderNumber,
      transactionId: payload.transactionId,
    });
    if (res.ok) {
      refreshBootstrap();
      showToast(
        language === 'bn'
          ? 'Transaction ID জমা হয়েছে! Owner অনুমোদন দিলে কয়েন যোগ হবে।'
          : 'Transaction ID submitted! Waiting for Owner verification.'
      );
    }
  };

  const showToast = (msg: string) => {
    setToastText(msg);
    window.setTimeout(() => {
      setToastText((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const grantXp = (xpGain: number) => {
    setCurrentUser((prev) => {
      let nextXp = prev.xp + xpGain;
      let nextLevel = prev.level;
      let nextTarget = prev.nextLevelXp;
      while (nextXp >= nextTarget) {
        nextXp -= nextTarget;
        nextLevel += 1;
        nextTarget = Math.round(nextTarget * 1.15);
      }
      return {...prev, xp: nextXp, level: nextLevel, nextLevelXp: nextTarget};
    });
  };

  const handleDemoAuth = (payload: {
    mode: 'login' | 'register' | 'preset';
    name?: string;
    country?: string;
    avatarUrl?: string;
  }) => {
    if (payload.mode === 'register' && payload.name) {
      const parts = payload.name.split(' ');
      const initials = parts
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || '')
        .join('');
      setCurrentUser((prev) => ({
        ...prev,
        id: `SJ-${Math.floor(100000 + Math.random() * 899999)}`,
        name: payload.name!,
        handle: `@${payload.name!.toLowerCase().replace(/\s+/g, '.')}`,
        country: payload.country || 'Dhaka, Bangladesh',
        initials: initials || 'SJ',
        avatarUrl: payload.avatarUrl ?? loadSavedProfilePhoto(),
      }));
    }
    setIsAuthenticated(true);
  };

  // Ledger Actions (note: Coin/Diamond purchases require Owner Admin approval)

  const handleSendGift = (gift: VirtualGift, recipient: UserProfile): boolean => {
    const res = ledgerRef.current.sendGift(gift, recipient.name);
    if (!res.ok) return false;
    syncLedger();
    grantXp(Math.max(15, Math.round(gift.coinCost / 3)));

    const giftName = language === 'bn' ? gift.nameBn : gift.nameEn;
    showToast(
      language === 'bn'
        ? `${recipient.name}-কে ${giftName} পাঠানো হয়েছে!`
        : `Sent ${giftName} to ${recipient.name}!`
    );

    if (activeRoomId) {
      setRooms((prev) =>
        prev.map((r) =>
          r.id === activeRoomId
            ? {
                ...r,
                messages: [
                  ...r.messages,
                  {
                    id: `rm-${Date.now()}`,
                    senderId: currentUser.id,
                    senderName: currentUser.name,
                    text:
                      language === 'bn'
                        ? `${recipient.name}-কে ${gift.nameBn} গিফট দিয়েছেন!`
                        : `Sent a ${gift.nameEn} to ${recipient.name}!`,
                    timestamp: 'Now',
                    kind: 'gift',
                    giftId: gift.id,
                  },
                ],
              }
            : r
        )
      );
    }

    setPosts((prev) =>
      prev.map((p) =>
        p.authorId === recipient.id
          ? {...p, giftsReceivedCount: p.giftsReceivedCount + 1}
          : p
      )
    );
    return true;
  };

  const handleSimulateReceiveGift = () => {
    const sampleGift = VIRTUAL_GIFTS[2];
    const sender = users[0];
    ledgerRef.current.simulateIncomingGift(sampleGift, sender.name);
    syncLedger();
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        kind: 'gift',
        titleEn: `${sender.name} sent a ${sampleGift.nameEn}`,
        titleBn: `${sender.name} একটি ${sampleGift.nameBn} পাঠিয়েছেন`,
        bodyEn: `+${sampleGift.diamondYield} Demo Diamonds added.`,
        bodyBn: `+${sampleGift.diamondYield} ডেমো ডায়মন্ড যোগ হয়েছে।`,
        timestamp: 'Just now',
        read: false,
      },
      ...prev,
    ]);
  };

  const handleExchangeDiamonds = (diamonds: number): boolean => {
    const res = ledgerRef.current.exchangeDiamondsToCoins(diamonds);
    if (!res.ok) return false;
    syncLedger();
    return true;
  };

  const handleBuyStoreItem = (item: StoreItem): boolean => {
    const res = ledgerRef.current.purchaseStoreItem(item);
    if (!res.ok) return false;
    syncLedger();
    setCurrentUser((prev) => ({
      ...prev,
      ownedItemIds: [...prev.ownedItemIds, item.id],
      equippedFrameId: item.category === 'frame' ? item.id : prev.equippedFrameId,
      equippedMicRingId:
        item.category === 'mic_ring' ? item.id : prev.equippedMicRingId,
    }));
    return true;
  };

  const handleEquipStoreItem = (item: StoreItem) => {
    setCurrentUser((prev) => ({
      ...prev,
      equippedFrameId:
        item.category === 'frame'
          ? prev.equippedFrameId === item.id
            ? null
            : item.id
          : prev.equippedFrameId,
      equippedMicRingId:
        item.category === 'mic_ring'
          ? prev.equippedMicRingId === item.id
            ? null
            : item.id
          : prev.equippedMicRingId,
    }));
  };

  const handlePurchaseMembership = async (
    packageId: string
  ): Promise<{
    ok: boolean;
    error?: string;
    action?: 'purchase' | 'renewal';
    expiresAt?: string | null;
  }> => {
    try {
      const res = await adminApi.purchaseMembership({
        userId: currentUser.id,
        userName: currentUser.name,
        packageId,
        idempotencyKey: `mship-${currentUser.id}-${packageId}-${Date.now()}`,
      });
      ledgerRef.current.syncServerWalletSnapshot(res.coinsAfter, wallet.diamonds);
      syncLedger();
      setCurrentUser((prev) => ({
        ...prev,
        vipTier: res.membership.vipTier,
        vipLevelCode: res.membership.vipLevelCode,
        membershipStatus: res.membership.membershipStatus,
        membershipPackageName: res.membership.membershipPackageName,
        membershipExpiresAt: res.membership.membershipExpiresAt,
      }));
      refreshBootstrap();
      return {
        ok: true,
        action: res.transaction.action === 'renewal' ? 'renewal' : 'purchase',
        expiresAt: res.membership.membershipExpiresAt,
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Membership activation failed.',
      };
    }
  };

  const handlePlayGameRound = async (payload: {
    gameId: string;
    entryCoins: number;
    choice?: string;
  }): Promise<GameRoundOutcome> => {
    try {
      const res = await adminApi.playGameRound({
        userId: currentUser.id,
        userName: currentUser.name,
        gameId: payload.gameId,
        entryCoins: payload.entryCoins,
        choice: payload.choice,
      });
      ledgerRef.current.syncServerWalletSnapshot(res.coinsAfter, wallet.diamonds);
      syncLedger();
      grantXp(res.xpEarned);
      refreshBootstrap();
      return {
        ok: true,
        gameId: res.gameId,
        roundNumber: res.roundNumber,
        won: res.won,
        entryCoins: res.entryCoins,
        rewardCoins: res.rewardCoins,
        netDelta: res.netDelta,
        xpEarned: res.xpEarned,
        coinsAfter: res.coinsAfter,
        outcomeEn: res.outcomeEn,
        outcomeBn: res.outcomeBn,
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Could not complete game round.',
      };
    }
  };

  // Room Interactions
  const handleTakeSeat = (roomId: string, seatNumber: number) => {
    setRooms((prev) =>
      prev.map((room) => {
        if (room.id !== roomId) return room;
        return {
          ...room,
          seats: room.seats.map((seat) => {
            if (seat.user?.id === currentUser.id) {
              return {...seat, user: null, isSpeaking: false, isMuted: false};
            }
            if (seat.seatNumber === seatNumber && !seat.isLocked && !seat.user) {
              return {
                ...seat,
                user: currentUser,
                isMuted: false,
                isSpeaking: true,
              };
            }
            return seat;
          }),
        };
      })
    );
  };

  const handleLeaveSeat = (roomId: string) => {
    setRooms((prev) =>
      prev.map((room) =>
        room.id === roomId
          ? {
              ...room,
              seats: room.seats.map((seat) =>
                seat.user?.id === currentUser.id
                  ? {...seat, user: null, isSpeaking: false, isMuted: false}
                  : seat
              ),
            }
          : room
      )
    );
  };

  const handleToggleMic = (roomId: string) => {
    setRooms((prev) =>
      prev.map((room) =>
        room.id === roomId
          ? {
              ...room,
              seats: room.seats.map((seat) =>
                seat.user?.id === currentUser.id
                  ? {...seat, isMuted: !seat.isMuted, isSpeaking: seat.isMuted}
                  : seat
              ),
            }
          : room
      )
    );
  };

  const handleSendRoomChat = (roomId: string, text: string) => {
    setRooms((prev) =>
      prev.map((room) =>
        room.id === roomId
          ? {
              ...room,
              messages: [
                ...room.messages,
                {
                  id: `rm-${Date.now()}`,
                  senderId: currentUser.id,
                  senderName: currentUser.name,
                  text,
                  timestamp: 'Now',
                  kind: 'chat',
                },
              ],
            }
          : room
      )
    );
    grantXp(5);
  };

  const handleCreateRoom = (
    title: string,
    category: VoiceRoom['category'],
    langTag: string
  ) => {
    const newId = `room-${Date.now()}`;
    const newRoom: VoiceRoom = {
      id: newId,
      titleEn: title,
      titleBn: title,
      category,
      languageTag: langTag,
      hostId: currentUser.id,
      listenerCount: 1,
      rtcState: 'ready_for_signaling',
      seats: Array.from({length: 10}, (_, idx) => ({
        seatNumber: idx + 1,
        user: idx === 0 ? currentUser : null,
        isHost: idx === 0,
        isMuted: false,
        isLocked: false,
        isSpeaking: idx === 0,
      })),
      messages: [],
    };
    setRooms((prev) => [newRoom, ...prev]);
    setActiveRoomId(newId);
    setActiveTab('rooms');
    setActiveSubView(null);
  };

  // Social Interactions
  const handleToggleLike = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              likedByMe: !p.likedByMe,
              likesCount: p.likedByMe ? p.likesCount - 1 : p.likesCount + 1,
            }
          : p
      )
    );
  };

  const handleCreatePost = (content: string) => {
    setPosts((prev) => [
      {
        id: `post-${Date.now()}`,
        authorId: currentUser.id,
        content,
        location: currentUser.country,
        createdAt: 'Just now',
        likesCount: 1,
        commentsCount: 0,
        giftsReceivedCount: 0,
        likedByMe: true,
        topic: 'Community',
      },
      ...prev,
    ]);
    grantXp(20);
  };

  const handleToggleFollow = (userId: string) => {
    const already = followedIds.includes(userId);
    setFollowedIds((prev) =>
      already ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
    setCurrentUser((prev) => ({
      ...prev,
      followingCount: already ? prev.followingCount - 1 : prev.followingCount + 1,
    }));
  };

  const handleSendDirectMessage = (threadId: string, text: string) => {
    setThreads((prev) =>
      prev.map((th) =>
        th.id === threadId
          ? {
              ...th,
              lastActive: 'Just now',
              unreadCount: 0,
              messages: [
                ...th.messages,
                {
                  id: `dm-${Date.now()}`,
                  senderId: currentUser.id,
                  text,
                  timestamp: 'Now',
                },
              ],
            }
          : th
      )
    );
  };

  const handleMarkThreadRead = (threadId: string) => {
    setThreads((prev) =>
      prev.map((th) => (th.id === threadId ? {...th, unreadCount: 0} : th))
    );
  };

  if (adminPortalOpen) {
    if (!adminToken || !adminSession) {
      return (
        <AdminAuthScreen
          language={language}
          onToggleLanguage={setLanguage}
          onBackToApp={() => setAdminPortalOpen(false)}
          onAuthenticated={(token, session) => {
            setAdminToken(token);
            setAdminSession(session);
          }}
        />
      );
    }

    return (
      <AdminDashboard
        language={language}
        onToggleLanguage={setLanguage}
        token={adminToken}
        session={adminSession}
        onBackToApp={() => setAdminPortalOpen(false)}
        onLogout={() => {
          if (adminToken) {
            adminApi.logout(adminToken).catch(() => {});
          }
          setAdminToken(null);
          setAdminSession(null);
          setAdminPortalOpen(false);
        }}
        onDataMutated={refreshBootstrap}
      />
    );
  }

  if (!isAuthenticated) {
    return (
      <AuthScreen
        language={language}
        onToggleLanguage={setLanguage}
        onCompleteDemoAuth={handleDemoAuth}
        onOpenAdminPortal={() => setAdminPortalOpen(true)}
      />
    );
  }

  const unreadNotifications = notifications.filter((n) => !n.read).length;
  const unreadMessages = threads.reduce((acc, th) => acc + th.unreadCount, 0);
  const activeRoom = rooms.find((r) => r.id === activeRoomId) || null;

  const renderMainContent = () => {
    if (activeSubView === 'wallet') {
      return (
        <WalletScreen
          language={language}
          currentUserId={currentUser.id}
          wallet={wallet}
          transactions={transactions}
          onBack={() => setActiveSubView(null)}
          onSimulateReceiveGift={handleSimulateReceiveGift}
          onExchangeDiamonds={handleExchangeDiamonds}
          serverPackages={publicBootstrap?.packages}
          paymentContactConfig={publicBootstrap?.paymentContactConfig}
          manualPaymentRequests={publicBootstrap?.manualPaymentRequests}
          onSubmitManualPayment={handleSubmitManualPayment}
        />
      );
    }

    if (activeSubView === 'store') {
      return (
        <StoreScreen
          language={language}
          currentUser={currentUser}
          coinBalance={wallet.coins}
          onBack={() => setActiveSubView(null)}
          onBuyItem={handleBuyStoreItem}
          onEquipItem={handleEquipStoreItem}
          onOpenWallet={() => setActiveSubView('wallet')}
        />
      );
    }

    if (activeSubView === 'games') {
      return (
        <GameLobbyScreen
          language={language}
          coinBalance={wallet.coins}
          onBack={() => setActiveSubView(null)}
          onPlayRound={handlePlayGameRound}
        />
      );
    }

    if (activeSubView === 'vip') {
      return (
        <VipScreen
          language={language}
          plans={publicBootstrap?.vipPlans || []}
          svipLevelBenefits={publicBootstrap?.svipLevelBenefits}
          currentTier={currentUser.vipTier}
          currentLevelCode={currentUser.vipLevelCode}
          membershipStatus={currentUser.membershipStatus}
          membershipExpiresAt={currentUser.membershipExpiresAt}
          coinBalance={wallet.coins}
          onBack={() => setActiveSubView(null)}
          onPurchaseMembership={handlePurchaseMembership}
        />
      );
    }

    if (activeSubView === 'earnings') {
      return (
        <EarningsScreen
          language={language}
          wallet={wallet}
          onBack={() => setActiveSubView(null)}
          onOpenWallet={() => setActiveSubView('wallet')}
        />
      );
    }

    if (activeSubView === 'notifications') {
      return (
        <NotificationsScreen
          language={language}
          notifications={notifications}
          onBack={() => setActiveSubView(null)}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({...n, read: true})))
          }
          onMarkOneRead={(id) =>
            setNotifications((prev) =>
              prev.map((n) => (n.id === id ? {...n, read: true} : n))
            )
          }
        />
      );
    }

    if (activeSubView === 'settings') {
      return (
        <SettingsScreen
          language={language}
          onChangeLanguage={setLanguage}
          settings={securitySettings}
          onUpdateSettings={setSecuritySettings}
          onBack={() => setActiveSubView(null)}
          onOpenAdminPortal={() => setAdminPortalOpen(true)}
          paymentContactConfig={publicBootstrap?.paymentContactConfig}
          onSignOut={() => {
            setActiveSubView(null);
            setActiveRoomId(null);
            setIsAuthenticated(false);
          }}
        />
      );
    }

    if (activeTab === 'rooms') {
      if (activeRoom) {
        return (
          <VoiceRoomStage
            room={activeRoom}
            currentUser={currentUser}
            language={language}
            onBack={() => setActiveRoomId(null)}
            onTakeSeat={handleTakeSeat}
            onLeaveSeat={handleLeaveSeat}
            onToggleMute={handleToggleMic}
            onSendChat={handleSendRoomChat}
            onOpenGiftSheet={(recipients) =>
              setGiftModalState({
                open: true,
                recipients: recipients.length > 0 ? recipients : users,
              })
            }
            onPreviewCall={(mode, peer) =>
              setCallPreview({open: true, mode, peer})
            }
            onOpenGames={() => setActiveSubView('games')}
          />
        );
      }

      return (
        <LiveRoomsScreen
          language={language}
          rooms={rooms}
          users={users}
          currentUser={currentUser}
          onEnterRoom={(roomId) => setActiveRoomId(roomId)}
          onCreateRoom={handleCreateRoom}
        />
      );
    }

    if (activeTab === 'messages') {
      return (
        <MessagesScreen
          language={language}
          currentUser={currentUser}
          users={users}
          threads={threads}
          onSendMessage={handleSendDirectMessage}
          onMarkThreadRead={handleMarkThreadRead}
          onOpenGiftForUser={(peer) =>
            setGiftModalState({
              open: true,
              recipients: [peer, ...users.filter((u) => u.id !== peer.id)],
              defaultRecipientId: peer.id,
            })
          }
          onPreviewCall={(mode, peer) =>
            setCallPreview({open: true, mode, peer})
          }
        />
      );
    }

    if (activeTab === 'profile') {
      return (
        <ProfileScreen
          language={language}
          currentUser={currentUser}
          users={users}
          followedIds={followedIds}
          wallet={wallet}
          onUpdateBio={(bio) => setCurrentUser((prev) => ({...prev, bio}))}
          onUpdatePhoto={(nextUrl) => {
            setCurrentUser((prev) => ({
              ...prev,
              avatarUrl:
                nextUrl ??
                (prev.id === INITIAL_CURRENT_USER.id
                  ? INITIAL_CURRENT_USER.avatarUrl
                  : undefined),
            }));
            if (nextUrl) {
              showToast(
                language === 'bn'
                  ? 'ছবি নির্বাচন করা হয়েছে'
                  : 'Profile photo updated'
              );
            }
          }}
          onToggleFollow={handleToggleFollow}
          onOpenSubView={(view) => setActiveSubView(view)}
        />
      );
    }

    return (
      <HomeScreen
        language={language}
        currentUser={currentUser}
        users={users}
        rooms={rooms}
        posts={posts}
        announcements={publicBootstrap?.announcements}
        onEnterRoom={(roomId) => {
          setActiveRoomId(roomId);
          setActiveTab('rooms');
          setActiveSubView(null);
        }}
        onSeeAllRooms={() => {
          setActiveRoomId(null);
          setActiveTab('rooms');
          setActiveSubView(null);
        }}
        onToggleLike={handleToggleLike}
        onCreatePost={handleCreatePost}
        onOpenGiftForUser={(user) =>
          setGiftModalState({
            open: true,
            recipients: [user, ...users.filter((u) => u.id !== user.id)],
            defaultRecipientId: user.id,
          })
        }
        onOpenSubView={(view) => setActiveSubView(view)}
        onInspectUser={(user) => setInspectedUser(user)}
      />
    );
  };

  return (
    <AppShell
      language={language}
      onToggleLanguage={setLanguage}
      activeTab={activeTab}
      activeSubView={activeSubView}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        if (tab !== 'rooms') setActiveRoomId(null);
      }}
      onSelectSubView={(view) => setActiveSubView(view)}
      currentUser={currentUser}
      wallet={wallet}
      unreadNotifications={unreadNotifications}
      unreadMessages={unreadMessages}
    >
      {renderMainContent()}

      {/* Gift Toast Notification */}
      {toastText && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-[#1E1128] text-white text-xs font-semibold shadow-xl border border-pink-400/30 whitespace-nowrap"
        >
          {toastText}
        </div>
      )}

      {/* Virtual Gift Sheet */}
      <GiftSheet
        open={giftModalState.open}
        onClose={() => setGiftModalState({open: false, recipients: []})}
        language={language}
        recipients={giftModalState.recipients}
        defaultRecipientId={giftModalState.defaultRecipientId}
        coinBalance={wallet.coins}
        onSendGift={handleSendGift}
        onOpenWallet={() => setActiveSubView('wallet')}
      />

      {/* Audio/Video Call Preview Modal */}
      <CallPreviewModal
        open={callPreview.open}
        mode={callPreview.mode}
        peer={callPreview.peer}
        language={language}
        onClose={() => setCallPreview({open: false, mode: 'audio', peer: null})}
      />

      {/* Quick User Profile Inspector Sheet */}
      <BottomSheet
        open={inspectedUser !== null}
        onClose={() => setInspectedUser(null)}
        title={inspectedUser?.name || ''}
      >
        {inspectedUser && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar
                src={inspectedUser.avatarUrl}
                name={inspectedUser.name}
                initials={inspectedUser.initials}
                tint={inspectedUser.avatarTint}
                size="lg"
                frameId={inspectedUser.equippedFrameId}
                vipTier={inspectedUser.vipTier}
              />
              <div>
                <p className="text-sm font-bold text-[#1E1128]">
                  {inspectedUser.name}
                </p>
                <p className="text-xs text-purple-900/70">
                  {inspectedUser.country} · {inspectedUser.id}
                </p>
                <p className="text-xs font-mono-num text-pink-700 mt-1">
                  Lv.{inspectedUser.level} · {inspectedUser.followersCount} followers
                </p>
              </div>
            </div>
            <p className="text-sm text-[#2A1838] leading-relaxed">
              {inspectedUser.bio}
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => handleToggleFollow(inspectedUser.id)}
                className="min-h-[44px] rounded-xl border border-purple-200 bg-[#F8F4FA] text-xs font-semibold text-purple-950"
              >
                {followedIds.includes(inspectedUser.id)
                  ? language === 'bn'
                    ? 'ফলোয়িং'
                    : 'Following'
                  : language === 'bn'
                    ? 'ফলো করুন'
                    : 'Follow'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = inspectedUser;
                  setInspectedUser(null);
                  setGiftModalState({
                    open: true,
                    recipients: [target],
                    defaultRecipientId: target.id,
                  });
                }}
                className="min-h-[44px] rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold"
              >
                {language === 'bn' ? 'গিফট পাঠান' : 'Send Gift'}
              </button>
            </div>
          </div>
        )}
      </BottomSheet>
    </AppShell>
  );
}
