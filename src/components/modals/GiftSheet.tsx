import React, {useState} from 'react';
import {Coins, Send} from 'lucide-react';
import {Language, UserProfile, VirtualGift} from '../../types/app';
import {VIRTUAL_GIFTS} from '../../data/demoData';
import {TRANSLATIONS} from '../../i18n/translations';
import {BottomSheet} from '../ui/BottomSheet';
import {GiftArt} from '../ui/GiftArt';

interface GiftSheetProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  recipients: UserProfile[];
  defaultRecipientId?: string;
  coinBalance: number;
  onSendGift: (gift: VirtualGift, recipient: UserProfile) => boolean;
  onOpenWallet: () => void;
}

export const GiftSheet: React.FC<GiftSheetProps> = ({
  open,
  onClose,
  language,
  recipients,
  defaultRecipientId,
  coinBalance,
  onSendGift,
  onOpenWallet,
}) => {
  const t = TRANSLATIONS[language];
  const [selectedGift, setSelectedGift] = useState<VirtualGift>(VIRTUAL_GIFTS[0]);
  const [recipientId, setRecipientId] = useState<string>(
    defaultRecipientId || recipients[0]?.id || ''
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeRecipient =
    recipients.find((r) => r.id === recipientId) || recipients[0];

  const handleConfirm = () => {
    if (!activeRecipient) return;
    const ok = onSendGift(selectedGift, activeRecipient);
    if (!ok) {
      setErrorMsg(
        language === 'bn'
          ? 'পর্যাপ্ত ডেমো কয়েন নেই। ওয়ালেট থেকে ডেমো টপ-আপ করুন।'
          : 'Not enough Demo Coins. Top up in Wallet to continue.'
      );
      return;
    }
    setErrorMsg(null);
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={language === 'bn' ? 'ভার্চুয়াল গিফট পাঠান' : 'Send Virtual Gift'}
    >
      <div className="space-y-4">
        {/* Recipient Selector */}
        {recipients.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-purple-950 mb-2">
              {language === 'bn' ? 'প্রাপক নির্বাচন করুন' : 'Select recipient'}
            </p>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {recipients.map((user) => {
                const active = activeRecipient?.id === user.id;
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => setRecipientId(user.id)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                      active
                        ? 'bg-purple-900 text-white border-purple-900'
                        : 'bg-[#F8F4FA] text-purple-950 border-purple-100 hover:bg-purple-100/70'
                    }`}
                  >
                    {user.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Gift Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {VIRTUAL_GIFTS.map((gift) => {
            const isSelected = selectedGift.id === gift.id;
            return (
              <button
                key={gift.id}
                type="button"
                onClick={() => {
                  setSelectedGift(gift);
                  setErrorMsg(null);
                }}
                className={`p-3 rounded-2xl border text-center flex flex-col items-center gap-1.5 transition-all ${
                  isSelected
                    ? 'border-pink-500 bg-pink-50/70 ring-1 ring-pink-500'
                    : 'border-purple-100 bg-white hover:bg-[#FAF6FD]'
                }`}
              >
                <GiftArt type={gift.artType} className="w-11 h-11" />
                <span className="text-xs font-semibold text-[#1E1128] line-clamp-1">
                  {language === 'bn' ? gift.nameBn : gift.nameEn}
                </span>
                <span className="text-[11px] font-mono-num font-semibold text-pink-700">
                  {gift.coinCost} {t.coinsLabel}
                </span>
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenWallet();
              }}
              className="font-semibold text-pink-700 underline shrink-0"
            >
              {t.walletTitle}
            </button>
          </div>
        )}

        {/* Footer Balance + Send CTA */}
        <div className="pt-2 border-t border-purple-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-purple-950">
            <Coins className="w-4 h-4 text-pink-600" />
            <span className="font-mono-num font-semibold">
              {coinBalance.toLocaleString()} {t.coinsLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold flex items-center gap-2 hover:opacity-95 active:scale-[0.98] transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {t.sendGift} · {selectedGift.coinCost}
            </span>
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};
