import React from 'react';
import {ArrowLeft, Bell, Eye, Gift, UserPlus} from 'lucide-react';
import {AppNotification, Language} from '../../types/app';
import {TRANSLATIONS} from '../../i18n/translations';

interface NotificationsScreenProps {
  language: Language;
  notifications: AppNotification[];
  onBack: () => void;
  onMarkAllRead: () => void;
  onMarkOneRead: (id: string) => void;
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({
  language,
  notifications,
  onBack,
  onMarkAllRead,
  onMarkOneRead,
}) => {
  const t = TRANSLATIONS[language];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-purple-950 hover:bg-purple-50"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1E1128]">
            {t.notificationsTitle}
          </h1>
        </div>

        <button
          type="button"
          onClick={onMarkAllRead}
          className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-pink-700 hover:bg-pink-50"
        >
          {t.markAllRead}
        </button>
      </div>

      <div className="rounded-2xl border border-purple-100 bg-white divide-y divide-purple-100/80 overflow-hidden">
        {notifications.map((item) => {
          const Icon =
            item.kind === 'gift'
              ? Gift
              : item.kind === 'visitor'
                ? Eye
                : item.kind === 'follow'
                  ? UserPlus
                  : Bell;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onMarkOneRead(item.id)}
              className={`w-full p-4 flex items-start gap-3 text-left transition-colors ${
                item.read ? 'bg-white' : 'bg-pink-50/45'
              } hover:bg-[#FAF6FD]`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  item.read
                    ? 'bg-[#F8F4FA] text-purple-700'
                    : 'bg-pink-100 text-pink-700'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-bold text-[#1E1128] truncate">
                    {language === 'bn' ? item.titleBn : item.titleEn}
                  </p>
                  <span className="text-[11px] text-purple-900/55 shrink-0 tabular-nums">
                    {item.timestamp}
                  </span>
                </div>
                <p className="text-xs text-purple-900/70 mt-0.5">
                  {language === 'bn' ? item.bodyBn : item.bodyEn}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
