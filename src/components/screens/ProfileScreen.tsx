import React, {useState} from 'react';
import {
  Award,
  Bell,
  Check,
  ChevronRight,
  Copy,
  Crown,
  Edit3,
  Gamepad2,
  Medal,
  Settings,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Language,
  RelationshipKind,
  SubView,
  UserProfile,
  WalletSnapshot,
} from '../../types/app';
import {STORE_ITEMS} from '../../data/demoData';
import {TRANSLATIONS} from '../../i18n/translations';
import {Avatar} from '../ui/Avatar';
import {BottomSheet} from '../ui/BottomSheet';
import {ProfilePhotoPicker} from '../ui/ProfilePhotoPicker';

interface ProfileScreenProps {
  language: Language;
  currentUser: UserProfile;
  users: UserProfile[];
  followedIds: string[];
  wallet: WalletSnapshot;
  onUpdateBio: (bio: string) => void;
  onUpdatePhoto: (nextPhotoUrl: string | undefined) => void;
  onToggleFollow: (userId: string) => void;
  onOpenSubView: (view: Exclude<SubView, null>) => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  language,
  currentUser,
  users,
  followedIds,
  wallet,
  onUpdateBio,
  onUpdatePhoto,
  onToggleFollow,
  onOpenSubView,
}) => {
  const t = TRANSLATIONS[language];
  const [copied, setCopied] = useState(false);
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(currentUser.bio);
  const [activeGraph, setActiveGraph] = useState<RelationshipKind | null>(null);

  const xpPercent = Math.min(
    100,
    Math.round((currentUser.xp / currentUser.nextLevelXp) * 100)
  );

  const ownedStoreItems = STORE_ITEMS.filter((item) =>
    currentUser.ownedItemIds.includes(item.id)
  );

  const handleCopyId = () => {
    navigator.clipboard?.writeText(currentUser.id).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveBio = (e: React.FormEvent) => {
    e.preventDefault();
    if (bioDraft.trim()) {
      onUpdateBio(bioDraft.trim());
    }
    setEditingBio(false);
  };

  const relationshipMetrics: Array<{
    key: RelationshipKind;
    label: string;
    count: number;
  }> = [
    {key: 'followers', label: t.followers, count: currentUser.followersCount},
    {key: 'following', label: t.following, count: currentUser.followingCount},
    {key: 'visitors', label: t.visitors, count: currentUser.visitorsCount},
    {key: 'friends', label: t.friends, count: currentUser.friendsCount},
    {key: 'family', label: t.family, count: currentUser.familyCount},
  ];

  const getGraphUsers = (kind: RelationshipKind): UserProfile[] => {
    if (kind === 'family') return users.filter((u) => Boolean(u.familyRole));
    if (kind === 'following') return users.filter((u) => followedIds.includes(u.id));
    return users;
  };

  return (
    <div className="space-y-5">
      {/* Profile Identity Card */}
      <section className="rounded-3xl border border-purple-100 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar
              src={currentUser.avatarUrl}
              name={currentUser.name}
              initials={currentUser.initials}
              tint={currentUser.avatarTint}
              size="xl"
              frameId={currentUser.equippedFrameId}
              vipTier={currentUser.vipTier}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1E1128]">
                  {currentUser.name}
                </h1>
                {currentUser.vipTier !== 'none' && (
                  <span className="text-xs font-bold text-pink-700">
                    ·{' '}
                    {currentUser.vipLevelCode && currentUser.vipLevelCode !== 'none'
                      ? currentUser.vipLevelCode.toUpperCase().replace('SVIP', 'SVIP ')
                      : currentUser.vipTier.toUpperCase()}
                    {currentUser.membershipExpiresAt
                      ? ` (${new Date(currentUser.membershipExpiresAt).toISOString().slice(0, 10)})`
                      : ''}
                  </span>
                )}
              </div>
              <p className="text-xs text-purple-900/70 mt-0.5">
                {currentUser.handle} · {currentUser.country}
              </p>

              <div className="mt-2 flex items-center gap-2">
                <span className="font-mono-num text-xs font-semibold text-purple-950 bg-[#F8F4FA] border border-purple-100 px-2.5 py-1 rounded-lg">
                  ID: {currentUser.id}
                </span>
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-pink-700 hover:bg-pink-50 flex items-center gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? t.copiedId : t.copyId}</span>
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditingBio((v) => !v)}
            className="min-h-[44px] px-4 rounded-xl border border-purple-200 bg-[#F8F4FA] text-xs font-semibold text-purple-950 flex items-center justify-center gap-1.5 hover:bg-purple-100 shrink-0"
          >
            <Edit3 className="w-3.5 h-3.5 text-pink-600" />
            <span>{t.editBio}</span>
          </button>
        </div>

        {/* Bio */}
        {editingBio ? (
          <form onSubmit={handleSaveBio} className="space-y-2.5">
            <textarea
              rows={2}
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value)}
              className="w-full rounded-xl border border-purple-200 bg-[#FAF7FC] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingBio(false)}
                className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold text-purple-900"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 rounded-xl bg-pink-600 text-white text-xs font-semibold"
              >
                {t.saveChanges}
              </button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-[#2A1838] leading-relaxed">{currentUser.bio}</p>
        )}

        {/* Profile Photo Picker */}
        <ProfilePhotoPicker
          language={language}
          currentPhotoUrl={currentUser.avatarUrl}
          onPhotoChange={onUpdatePhoto}
        />

        {/* Level & XP Progress */}
        <div className="rounded-2xl bg-[#FAF6FD] border border-purple-100 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-purple-950">
              {t.levelLabel} {currentUser.level}
            </span>
            <span className="font-mono-num text-purple-800/80">
              {currentUser.xp.toLocaleString()} / {currentUser.nextLevelXp.toLocaleString()} XP
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-purple-100 overflow-hidden">
            <div
              style={{width: `${xpPercent}%`}}
              className="h-full rounded-full bg-gradient-to-r from-pink-500 to-purple-600"
            />
          </div>
        </div>

        {/* Social Graph Metrics */}
        <div className="grid grid-cols-5 gap-1.5 pt-1">
          {relationshipMetrics.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setActiveGraph(m.key)}
              className="min-h-[56px] p-2 rounded-xl hover:bg-[#FAF6FD] text-center transition-colors"
            >
              <p className="font-mono-num text-sm sm:text-base font-bold text-[#1E1128]">
                {m.count}
              </p>
              <p className="text-[11px] text-purple-900/70 truncate mt-0.5">
                {m.label}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Badges, Medals, Crowns & User Items */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-purple-100 bg-white p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-[#1E1128]">
            {t.badgesMedalsCrowns}
          </h2>
          <div className="space-y-2.5">
            {currentUser.badges.map((badge) => {
              const Icon =
                badge.kind === 'crown'
                  ? Crown
                  : badge.kind === 'medal'
                    ? Medal
                    : Award;
              return (
                <div
                  key={badge.id}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FAF6FD] border border-purple-100/80"
                >
                  <div className="w-9 h-9 rounded-xl bg-white border border-purple-100 flex items-center justify-center text-pink-600 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#1E1128]">
                      {language === 'bn' ? badge.nameBn : badge.nameEn}
                    </p>
                    <p className="text-[11px] text-purple-900/70 truncate">
                      {language === 'bn' ? badge.descriptionBn : badge.descriptionEn}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-purple-100 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#1E1128]">
              {t.userItems}
            </h2>
            <button
              type="button"
              onClick={() => onOpenSubView('store')}
              className="text-xs font-semibold text-pink-700 hover:underline"
            >
              {t.storeTitle}
            </button>
          </div>
          <div className="space-y-2.5">
            {ownedStoreItems.map((item) => {
              const equipped =
                currentUser.equippedFrameId === item.id ||
                currentUser.equippedMicRingId === item.id;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#FAF6FD] border border-purple-100/80"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl bg-gradient-to-br ${item.previewColor} shrink-0`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1E1128] truncate">
                        {language === 'bn' ? item.nameBn : item.nameEn}
                      </p>
                      <p className="text-[11px] text-purple-900/65">
                        {equipped ? t.equipped : t.owned}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Account Menu List */}
      <section className="rounded-2xl border border-purple-100 bg-white divide-y divide-purple-100/80 overflow-hidden">
        {[
          {
            id: 'wallet' as const,
            title: t.walletTitle,
            meta: `${wallet.coins.toLocaleString()} ${t.coinsLabel} · ${wallet.diamonds.toLocaleString()} ${t.diamondsLabel}`,
            icon: Wallet,
          },
          {
            id: 'store' as const,
            title: t.storeTitle,
            meta: language === 'bn' ? 'ফ্রেম, মাইক রিং ও এন্ট্রি' : 'Frames, Mic Rings & Entrances',
            icon: ShoppingBag,
          },
          {
            id: 'games' as const,
            title: t.gamesTitle,
            meta:
              language === 'bn'
                ? '৮টি মিনি গেম · সার্ভার কয়েন রিওয়ার্ড'
                : '8 Mini Games · Server Coin Rewards',
            icon: Gamepad2,
          },
          {
            id: 'vip' as const,
            title: t.vipTitle,
            meta: `Current: ${currentUser.vipTier.toUpperCase()}`,
            icon: Crown,
          },
          {
            id: 'earnings' as const,
            title: t.earningsTitle,
            meta: t.earningsDemoTag,
            icon: TrendingUp,
          },
          {
            id: 'notifications' as const,
            title: t.notificationsTitle,
            meta: language === 'bn' ? 'গিফট, ভিজিটর ও ফলো আপডেট' : 'Gifts, Visitors & Follows',
            icon: Bell,
          },
          {
            id: 'settings' as const,
            title: t.settingsTitle,
            meta: language === 'bn' ? 'ভাষা, প্রাইভেসি ও নিরাপত্তা' : 'Language, Privacy & Security',
            icon: Settings,
          },
        ].map((row) => {
          const Icon = row.icon;
          return (
            <button
              key={row.id}
              type="button"
              onClick={() => onOpenSubView(row.id)}
              className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FAF6FD] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#1E1128] truncate">
                    {row.title}
                  </p>
                  <p className="text-xs text-purple-900/65 truncate">{row.meta}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-purple-400 shrink-0" />
            </button>
          );
        })}
      </section>

      {/* Social Graph Modal */}
      <BottomSheet
        open={activeGraph !== null}
        onClose={() => setActiveGraph(null)}
        title={
          activeGraph
            ? relationshipMetrics.find((m) => m.key === activeGraph)?.label || ''
            : ''
        }
      >
        {activeGraph && (
          <div className="divide-y divide-purple-100/80">
            {getGraphUsers(activeGraph).map((person) => {
              const isFollowing = followedIds.includes(person.id);
              return (
                <div
                  key={person.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      src={person.avatarUrl}
                      name={person.name}
                      initials={person.initials}
                      tint={person.avatarTint}
                      size="sm"
                      frameId={person.equippedFrameId}
                      vipTier={person.vipTier}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1E1128] truncate">
                        {person.name}
                        {activeGraph === 'family' && person.familyRole
                          ? ` · ${person.familyRole}`
                          : ''}
                      </p>
                      <p className="text-[11px] text-purple-900/65 truncate">
                        {activeGraph === 'visitors' && person.visitedAt
                          ? `${language === 'bn' ? 'ভিজিট:' : 'Visited'} ${person.visitedAt}`
                          : `${person.country} · ${person.id}`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleFollow(person.id)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold shrink-0 ${
                      isFollowing
                        ? 'bg-[#F8F4FA] text-purple-950 border border-purple-200'
                        : 'bg-pink-600 text-white'
                    }`}
                  >
                    {isFollowing
                      ? language === 'bn'
                        ? 'ফলোয়িং'
                        : 'Following'
                      : language === 'bn'
                        ? 'ফলো'
                        : 'Follow'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </BottomSheet>
    </div>
  );
};
