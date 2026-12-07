import React, {useState} from 'react';
import {ArrowLeft, Check, Coins, ShoppingBag} from 'lucide-react';
import {Language, StoreItem, UserProfile} from '../../types/app';
import {STORE_ITEMS} from '../../data/demoData';
import {TRANSLATIONS} from '../../i18n/translations';

interface StoreScreenProps {
  language: Language;
  currentUser: UserProfile;
  coinBalance: number;
  onBack: () => void;
  onBuyItem: (item: StoreItem) => boolean;
  onEquipItem: (item: StoreItem) => void;
  onOpenWallet: () => void;
}

export const StoreScreen: React.FC<StoreScreenProps> = ({
  language,
  currentUser,
  coinBalance,
  onBack,
  onBuyItem,
  onEquipItem,
  onOpenWallet,
}) => {
  const t = TRANSLATIONS[language];
  const [filter, setFilter] = useState<'all' | StoreItem['category']>('all');
  const [notice, setNotice] = useState<string | null>(null);

  const items = STORE_ITEMS.filter(
    (item) => filter === 'all' || item.category === filter
  );

  const handleBuy = (item: StoreItem) => {
    const ok = onBuyItem(item);
    if (!ok) {
      setNotice(
        language === 'bn'
          ? 'কেনার জন্য পর্যাপ্ত ডেমো কয়েন নেই। ওয়ালেট থেকে ডেমো কয়েন যোগ করুন।'
          : 'Insufficient Demo Coins. Add demo coins in Wallet first.'
      );
      return;
    }
    setNotice(
      language === 'bn'
        ? `${item.nameBn} সংগ্রহ করা হয়েছে!`
        : `Unlocked ${item.nameEn}!`
    );
  };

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
            {t.storeTitle}
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenWallet}
          className="min-h-[40px] px-3.5 rounded-xl bg-pink-50 border border-pink-200 text-pink-900 text-xs font-semibold flex items-center gap-1.5"
        >
          <Coins className="w-3.5 h-3.5 text-pink-600" />
          <span className="font-mono-num">{coinBalance.toLocaleString()}</span>
        </button>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            {id: 'all', en: 'All Items', bn: 'সব আইটেম'},
            {id: 'frame', en: 'Frames', bn: 'ফ্রেম'},
            {id: 'mic_ring', en: 'Mic Rings', bn: 'মাইক রিং'},
            {id: 'entrance', en: 'Entrances', bn: 'এন্ট্রি'},
            {id: 'bubble', en: 'Bubbles', bn: 'বাবল'},
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
              filter === tab.id
                ? 'bg-purple-900 text-white'
                : 'bg-white border border-purple-100 text-purple-950/75 hover:bg-[#F8F4FA]'
            }`}
          >
            {language === 'bn' ? tab.bn : tab.en}
          </button>
        ))}
      </div>

      {notice && (
        <div className="rounded-2xl border border-pink-200 bg-pink-50 px-4 py-3 text-xs font-semibold text-pink-950">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => {
          const isOwned = currentUser.ownedItemIds.includes(item.id);
          const isEquipped =
            currentUser.equippedFrameId === item.id ||
            currentUser.equippedMicRingId === item.id;

          return (
            <div
              key={item.id}
              className="rounded-2xl border border-purple-100 bg-white p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${item.previewColor} flex items-center justify-center text-white shrink-0 shadow-sm`}
                >
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-purple-800/70">
                    {item.category.replace('_', ' ')}
                  </p>
                  <h2 className="text-sm font-bold text-[#1E1128]">
                    {language === 'bn' ? item.nameBn : item.nameEn}
                  </h2>
                  <p className="text-xs text-purple-900/70 mt-1 leading-relaxed">
                    {language === 'bn' ? item.descriptionBn : item.descriptionEn}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-purple-100/80 flex items-center justify-between gap-2">
                <span className="font-mono-num text-xs font-bold text-pink-700 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" />
                  {item.priceCoins} {t.coinsLabel}
                </span>

                {isOwned ? (
                  item.category === 'frame' || item.category === 'mic_ring' ? (
                    <button
                      type="button"
                      onClick={() => onEquipItem(item)}
                      className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                        isEquipped
                          ? 'bg-purple-100 text-purple-950'
                          : 'bg-purple-900 text-white hover:bg-purple-800'
                      }`}
                    >
                      {isEquipped && <Check className="w-3.5 h-3.5" />}
                      <span>{isEquipped ? t.equipped : t.equip}</span>
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-purple-700">
                      {t.owned}
                    </span>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => handleBuy(item)}
                    className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold hover:opacity-95"
                  >
                    {t.buyNow}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
