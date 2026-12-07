import React from 'react';
import {
  Bell,
  Coins,
  Crown,
  Gamepad2,
  Home,
  MessageCircle,
  Mic,
  Radio,
  Settings,
  ShoppingBag,
  TrendingUp,
  User,
  Wallet,
} from 'lucide-react';
import {Language, MainTab, SubView, UserProfile, WalletSnapshot} from '../../types/app';
import {TRANSLATIONS} from '../../i18n/translations';
import {Avatar} from '../ui/Avatar';

interface AppShellProps {
  language: Language;
  onToggleLanguage: (lang: Language) => void;
  activeTab: MainTab;
  activeSubView: SubView;
  onSelectTab: (tab: MainTab) => void;
  onSelectSubView: (view: SubView) => void;
  currentUser: UserProfile;
  wallet: WalletSnapshot;
  unreadNotifications: number;
  unreadMessages: number;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  language,
  onToggleLanguage,
  activeTab,
  activeSubView,
  onSelectTab,
  onSelectSubView,
  currentUser,
  wallet,
  unreadNotifications,
  unreadMessages,
  children,
}) => {
  const t = TRANSLATIONS[language];

  const navItems: Array<{
    id: MainTab;
    label: string;
    icon: React.ComponentType<{className?: string}>;
    badge?: number;
  }> = [
    {id: 'home', label: t.navHome, icon: Home},
    {id: 'messages', label: t.navMessages, icon: MessageCircle, badge: unreadMessages},
    {id: 'rooms', label: t.navRooms, icon: Radio},
    {id: 'profile', label: t.navProfile, icon: User},
  ];

  const quickLinks: Array<{
    id: Exclude<SubView, null>;
    label: string;
    icon: React.ComponentType<{className?: string}>;
  }> = [
    {id: 'wallet', label: t.walletTitle, icon: Wallet},
    {id: 'games', label: t.gamesTitle, icon: Gamepad2},
    {id: 'store', label: t.storeTitle, icon: ShoppingBag},
    {id: 'vip', label: t.vipTitle, icon: Crown},
    {id: 'earnings', label: t.earningsTitle, icon: TrendingUp},
    {id: 'notifications', label: t.notificationsTitle, icon: Bell},
    {id: 'settings', label: t.settingsTitle, icon: Settings},
  ];

  return (
    <div className="min-h-screen bg-[#FDFBFE] text-[#1E1128] flex flex-col">
      {/* Compact Sticky Top App Bar (52px on mobile to keep sticky chrome well under 15% cap) */}
      <header className="sticky top-0 z-30 h-[52px] lg:h-16 bg-white/90 backdrop-blur-md border-b border-purple-100/80 px-4 lg:px-8 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            onSelectSubView(null);
            onSelectTab('home');
          }}
          className="flex items-center gap-2.5 shrink-0 text-left"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-600 to-purple-700 flex items-center justify-center text-white shadow-sm">
            <Mic className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-base sm:text-lg tracking-tight text-[#1E1128] whitespace-nowrap">
            {language === 'bn' ? 'সবার জান · Sobar Jan' : 'Sobar Jan · সবার জান'}
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {/* Bilingual Switch */}
          <button
            type="button"
            onClick={() => onToggleLanguage(language === 'en' ? 'bn' : 'en')}
            className="min-h-[40px] px-3 rounded-xl border border-purple-200/80 bg-[#F8F4FA] text-xs font-semibold text-purple-950 hover:bg-purple-100/70 transition-colors whitespace-nowrap"
            aria-label="Toggle Language"
          >
            {language === 'en' ? 'বাংলা' : 'EN'}
          </button>

          {/* Wallet Quick Chip */}
          <button
            type="button"
            onClick={() => onSelectSubView('wallet')}
            className="min-h-[40px] px-3 rounded-xl bg-pink-50 border border-pink-200/80 text-pink-900 text-xs font-semibold flex items-center gap-1.5 hover:bg-pink-100/70 transition-colors whitespace-nowrap"
          >
            <Coins className="w-3.5 h-3.5 text-pink-600" />
            <span className="font-mono-num">{wallet.coins.toLocaleString()}</span>
          </button>

          {/* Notifications Trigger */}
          <button
            type="button"
            onClick={() => onSelectSubView('notifications')}
            className="relative min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-purple-950 hover:bg-purple-50 transition-colors"
            aria-label={t.notificationsTitle}
          >
            <Bell className="w-5 h-5" />
            {unreadNotifications > 0 && (
              <span className="absolute top-2 right-2 min-w-[16px] h-4 px-1 rounded-full bg-pink-600 text-white text-[10px] font-bold flex items-center justify-center">
                {unreadNotifications}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Responsive Container */}
      <div className="flex-1 w-full max-w-7xl mx-auto flex">
        {/* Desktop Navigation Rail */}
        <aside className="hidden lg:flex lg:w-64 xl:w-72 shrink-0 flex-col justify-between border-r border-purple-100/80 bg-white/60 px-4 py-6 sticky top-16 h-[calc(100vh-4rem)]">
          <div className="space-y-6">
            <nav className="space-y-1" aria-label="Primary Navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeSubView === null && activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectSubView(null);
                      onSelectTab(item.id);
                    }}
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-gradient-to-r from-pink-600 to-purple-700 text-white shadow-sm'
                        : 'text-purple-950/80 hover:bg-[#F8F4FA] hover:text-[#1E1128]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && item.badge > 0 ? (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[11px] font-mono-num ${
                          isActive
                            ? 'bg-white/25 text-white'
                            : 'bg-pink-100 text-pink-800'
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-purple-100">
              <p className="px-3 mb-2 text-xs font-semibold text-purple-900/55">
                {t.quickActionsHeading}
              </p>
              <div className="space-y-1">
                {quickLinks.map((link) => {
                  const Icon = link.icon;
                  const isActive = activeSubView === link.id;
                  return (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => onSelectSubView(link.id)}
                      className={`w-full min-h-[40px] px-3.5 py-2 rounded-xl flex items-center gap-3 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-purple-100 text-purple-950'
                          : 'text-purple-950/75 hover:bg-[#F8F4FA]'
                      }`}
                    >
                      <Icon className="w-4 h-4 text-pink-600" />
                      <span className="truncate">{link.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* User Card Summary */}
          <button
            type="button"
            onClick={() => {
              onSelectSubView(null);
              onSelectTab('profile');
            }}
            className="w-full p-3 rounded-2xl border border-purple-100 bg-white flex items-center gap-3 text-left hover:border-pink-200 transition-colors"
          >
            <Avatar
              src={currentUser.avatarUrl}
              name={currentUser.name}
              initials={currentUser.initials}
              tint={currentUser.avatarTint}
              size="sm"
              frameId={currentUser.equippedFrameId}
              vipTier={currentUser.vipTier}
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#1E1128] truncate">
                {currentUser.name}
              </p>
              <p className="text-[11px] font-mono-num text-purple-800/70">
                {currentUser.id} · Lv.{currentUser.level}
              </p>
            </div>
          </button>
        </aside>

        {/* Scrollable Content Stage */}
        <main className="flex-1 min-w-0 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (4 Tabs: Home, Messages, Live Rooms, Profile) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-purple-100 pb-safe"
      >
        <div className="grid grid-cols-4 h-14 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSubView === null && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSubView(null);
                  onSelectTab(item.id);
                }}
                className={`relative h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  isActive ? 'text-pink-600' : 'text-purple-950/60 hover:text-purple-950'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-pink-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
