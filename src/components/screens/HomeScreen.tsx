import React, {useState} from 'react';
import {
  Crown,
  Gamepad2,
  Gift,
  Heart,
  Headphones,
  MessageSquare,
  Plus,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Language,
  SocialPost,
  SubView,
  UserProfile,
  VoiceRoom,
} from '../../types/app';
import type {AppAnnouncement} from '../../types/admin';
import {HERO_LOUNGE_IMAGE} from '../../data/demoData';
import {TRANSLATIONS} from '../../i18n/translations';
import {Avatar} from '../ui/Avatar';

interface HomeScreenProps {
  language: Language;
  currentUser: UserProfile;
  users: UserProfile[];
  rooms: VoiceRoom[];
  posts: SocialPost[];
  onEnterRoom: (roomId: string) => void;
  onSeeAllRooms: () => void;
  onToggleLike: (postId: string) => void;
  onCreatePost: (content: string) => void;
  onOpenGiftForUser: (user: UserProfile) => void;
  onOpenSubView: (view: Exclude<SubView, null>) => void;
  onInspectUser: (user: UserProfile) => void;
  announcements?: AppAnnouncement[];
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  language,
  currentUser,
  users,
  rooms,
  posts,
  onEnterRoom,
  onSeeAllRooms,
  onToggleLike,
  onCreatePost,
  onOpenGiftForUser,
  onOpenSubView,
  onInspectUser,
  announcements = [],
}) => {
  const t = TRANSLATIONS[language];
  const [composerOpen, setComposerOpen] = useState(false);
  const [newPostText, setNewPostText] = useState('');

  const featuredRoom = rooms[0];
  const allUsers = [currentUser, ...users];

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostText.trim()) return;
    onCreatePost(newPostText.trim());
    setNewPostText('');
    setComposerOpen(false);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Main Feed Column */}
      <div className="xl:col-span-8 space-y-6">
        {announcements.length > 0 && (
          <section className="rounded-2xl border border-pink-200/80 bg-[#FDF2F8] p-4 space-y-1">
            <p className="text-xs font-bold text-pink-800">
              {language === 'bn' ? announcements[0].titleBn : announcements[0].titleEn}
            </p>
            <p className="text-xs text-purple-950/80">
              {language === 'bn' ? announcements[0].bodyBn : announcements[0].bodyEn}
            </p>
          </section>
        )}

        {/* Featured Voice Lounge Hero */}
        {featuredRoom && (
          <section className="relative rounded-3xl overflow-hidden border border-purple-100 bg-purple-950 text-white min-h-[220px] sm:min-h-[260px] flex flex-col justify-end">
            <img
              src={HERO_LOUNGE_IMAGE}
              alt={language === 'bn' ? featuredRoom.titleBn : featuredRoom.titleEn}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1E1128]/95 via-[#2D1144]/60 to-transparent" />
            <div className="relative z-10 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-lg">
                <p className="text-xs font-medium text-pink-200">
                  {t.featuredRoomLabel} · {featuredRoom.languageTag}
                </p>
                <h1 className="font-display text-xl sm:text-2xl font-bold mt-1 leading-snug">
                  {language === 'bn' ? featuredRoom.titleBn : featuredRoom.titleEn}
                </h1>
                <p className="text-xs text-purple-100/85 mt-1.5 tabular-nums">
                  {featuredRoom.listenerCount}{' '}
                  {language === 'bn' ? 'জন শ্রোতা যুক্ত আছেন' : 'listeners tuned in'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onEnterRoom(featuredRoom.id)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.98] transition-all shrink-0 shadow-lg"
              >
                <Headphones className="w-4 h-4" />
                <span>{t.enterRoom}</span>
              </button>
            </div>
          </section>
        )}

        {/* Mobile Quick Hub Links (Hidden on Desktop where Rail is visible) */}
        <section className="lg:hidden grid grid-cols-4 gap-2">
          {[
            {id: 'wallet' as const, label: t.coinsLabel, icon: Wallet},
            {id: 'store' as const, label: t.storeTitle, icon: ShoppingBag},
            {id: 'vip' as const, label: 'VIP', icon: Crown},
            {id: 'earnings' as const, label: language === 'bn' ? 'আয়' : 'Earnings', icon: TrendingUp},
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenSubView(item.id)}
                className="min-h-[60px] p-2.5 rounded-2xl border border-purple-100 bg-white flex flex-col items-center justify-center gap-1 text-purple-950 hover:bg-[#FAF6FD] transition-colors"
              >
                <Icon className="w-4 h-4 text-pink-600" />
                <span className="text-[11px] font-semibold truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </section>

        {/* Sobar Jan Game Lobby Launch Card */}
        <section className="rounded-2xl border border-pink-200/80 bg-gradient-to-r from-purple-700 to-pink-600 p-4 text-white flex items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Gamepad2 className="w-5 h-5 text-yellow-200" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-bold truncate">
                {language === 'bn' ? 'সবার জান গেম জোন (GAME LOBBY)' : 'Sobar Jan Game Zone'}
              </p>
              <p className="text-xs text-pink-100/95 truncate">
                {language === 'bn'
                  ? '🍔 Delicious · 🦈 Fisher · 🍉 Fruit Carnival · 🎡 Lucky Spin ও আরও খেলা'
                  : 'Delicious · Fisher · Fruit Carnival · Lucky Spin & 4 more games'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenSubView('games')}
            className="min-h-[40px] px-4 rounded-xl bg-white text-purple-900 text-xs font-extrabold hover:bg-pink-50 transition-colors shrink-0"
          >
            {language === 'bn' ? 'খেলুন' : 'Play'}
          </button>
        </section>

        {/* Active Live Rooms Carousel */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#1E1128]">
              {t.liveRoomsHeading}
            </h2>
            <button
              type="button"
              onClick={onSeeAllRooms}
              className="min-h-[40px] px-2 text-xs font-semibold text-pink-700 hover:text-purple-800 transition-colors"
            >
              {t.seeAll}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {rooms.slice(0, 4).map((room) => {
              const host = allUsers.find((u) => u.id === room.hostId) || users[0];
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => onEnterRoom(room.id)}
                  className="group text-left rounded-2xl border border-purple-100 bg-white overflow-hidden hover:border-pink-200 transition-all flex items-stretch"
                >
                  <div className="w-24 sm:w-28 shrink-0 bg-gradient-to-br from-pink-100 to-purple-100 relative overflow-hidden">
                    {room.coverUrl && (
                      <img
                        src={room.coverUrl}
                        alt={room.titleEn}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                  </div>
                  <div className="p-3.5 flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] font-medium text-purple-800/70 truncate">
                        {room.category} · {room.languageTag}
                      </p>
                      <h3 className="text-sm font-bold text-[#1E1128] line-clamp-1 mt-0.5">
                        {language === 'bn' ? room.titleBn : room.titleEn}
                      </h3>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-xs text-purple-950/75 truncate">
                        {host?.name}
                      </span>
                      <span className="text-xs font-mono-num font-semibold text-pink-700 shrink-0">
                        {room.listenerCount}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Community Moments Feed */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#1E1128]">
              {t.momentsHeading}
            </h2>
            <button
              type="button"
              onClick={() => setComposerOpen((v) => !v)}
              className="min-h-[40px] px-3.5 rounded-xl bg-pink-600 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-pink-700 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'নতুন পোস্ট' : 'Share Moment'}</span>
            </button>
          </div>

          {composerOpen && (
            <form
              onSubmit={handlePublish}
              className="rounded-2xl border border-purple-200 bg-white p-4 space-y-3"
            >
              <textarea
                rows={3}
                value={newPostText}
                onChange={(e) => setNewPostText(e.target.value)}
                placeholder={
                  language === 'bn'
                    ? 'আপনার মনের কথা বা ভয়েস রুমের আপডেট লিখুন...'
                    : 'Share a story, song lyric, or invite friends to a room...'
                }
                className="w-full rounded-xl border border-purple-100 bg-[#FAF7FC] p-3 text-sm text-[#1E1128] focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="min-h-[40px] px-4 rounded-xl text-xs font-semibold text-purple-900 hover:bg-purple-50"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-xl bg-purple-700 text-white text-xs font-semibold hover:bg-purple-800"
                >
                  {language === 'bn' ? 'প্রকাশ করুন' : 'Publish'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {posts.map((post) => {
              const author =
                allUsers.find((u) => u.id === post.authorId) || currentUser;
              return (
                <article
                  key={post.id}
                  className="rounded-2xl border border-purple-100 bg-white p-4 sm:p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onInspectUser(author)}
                      className="flex items-center gap-3 text-left min-w-0"
                    >
                      <Avatar
                        src={author.avatarUrl}
                        name={author.name}
                        initials={author.initials}
                        tint={author.avatarTint}
                        size="sm"
                        frameId={author.equippedFrameId}
                        vipTier={author.vipTier}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#1E1128] truncate">
                          {author.name}
                        </p>
                        <p className="text-xs text-purple-900/65 truncate">
                          {post.location} · {post.createdAt} · {post.topic}
                        </p>
                      </div>
                    </button>
                    <span className="text-xs font-mono-num text-purple-800/60 shrink-0">
                      Lv.{author.level}
                    </span>
                  </div>

                  <p className="text-sm text-[#2A1838] leading-relaxed">
                    {post.content}
                  </p>

                  <div className="pt-2 border-t border-purple-100/80 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleLike(post.id)}
                        className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                          post.likedByMe
                            ? 'bg-pink-50 text-pink-700'
                            : 'text-purple-950/75 hover:bg-purple-50'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${post.likedByMe ? 'fill-pink-600 text-pink-600' : ''}`}
                        />
                        <span className="tabular-nums">{post.likesCount}</span>
                      </button>

                      <span className="min-h-[40px] px-2.5 rounded-xl text-xs text-purple-950/70 flex items-center gap-1.5">
                        <MessageSquare className="w-4 h-4" />
                        <span className="tabular-nums">{post.commentsCount}</span>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenGiftForUser(author)}
                      className="min-h-[40px] px-3.5 rounded-xl border border-pink-200 bg-pink-50/60 text-pink-800 text-xs font-semibold flex items-center gap-1.5 hover:bg-pink-100 transition-colors"
                    >
                      <Gift className="w-3.5 h-3.5 text-pink-600" />
                      <span>
                        {t.sendGift} ({post.giftsReceivedCount})
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Desktop Right Community Column */}
      <aside className="hidden xl:block xl:col-span-4 space-y-5">
        <div className="rounded-2xl border border-purple-100 bg-white p-5 space-y-4">
          <h3 className="font-display text-sm font-bold text-[#1E1128]">
            {language === 'bn' ? 'আন্তর্জাতিক সদস্যবৃন্দ' : 'Global Hosts & Friends'}
          </h3>
          <div className="divide-y divide-purple-100/80">
            {users.map((person) => (
              <button
                key={person.id}
                type="button"
                onClick={() => onInspectUser(person)}
                className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FAF6FD] -mx-2 px-2 rounded-xl transition-colors"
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
                    </p>
                    <p className="text-[11px] text-purple-900/65 truncate">
                      {person.country}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-mono-num font-semibold text-purple-700 shrink-0">
                  Lv.{person.level}
                </span>
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};
