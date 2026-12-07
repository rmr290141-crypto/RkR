import React, {useState} from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Clock,
  Coins,
  Copy,
  CreditCard,
  Gem,
  Lock,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  Language,
  TransactionType,
  WalletSnapshot,
  WalletTransaction,
} from '../../types/app';
import type {
  CurrencyPackage,
  ManualPaymentRequest,
  PaymentContactConfig,
} from '../../types/admin';
import {TRANSLATIONS} from '../../i18n/translations';
import {
  DEFAULT_PAYMENT_CONTACT_CONFIG,
  buildWhatsAppUrl,
} from '../../utils/contactLinks';
import {DemoNoticeBanner} from '../ui/DemoNoticeBanner';
import {BottomSheet} from '../ui/BottomSheet';

interface WalletScreenProps {
  language: Language;
  currentUserId: string;
  wallet: WalletSnapshot;
  transactions: readonly WalletTransaction[];
  onBack: () => void;
  onSimulateReceiveGift: () => void;
  onExchangeDiamonds: (diamonds: number) => boolean;
  serverPackages?: CurrencyPackage[];
  paymentContactConfig?: PaymentContactConfig;
  manualPaymentRequests?: ManualPaymentRequest[];
  onSubmitManualPayment?: (payload: {
    packageId: string;
    method: 'bkash' | 'nagad';
    senderNumber: string;
    transactionId: string;
  }) => Promise<void>;
}

const FALLBACK_PACKS: CurrencyPackage[] = [
  {id: 'pkg-c500', currency: 'coins', nameEn: 'Starter Rose Pack', nameBn: 'স্টার্টার রোজ প্যাক', quantity: 500, bonusQuantity: 25, priceUsd: 1.99, priceBdt: 220, enabled: true},
  {id: 'pkg-c1200', currency: 'coins', nameEn: 'Popular Adda Pack', nameBn: 'পপুলার আড্ডা প্যাক', quantity: 1200, bonusQuantity: 120, priceUsd: 4.49, priceBdt: 490, enabled: true},
  {id: 'pkg-c3000', currency: 'coins', nameEn: 'Royal Host Pack', nameBn: 'রয়্যাল হোস্ট প্যাক', quantity: 3000, bonusQuantity: 400, priceUsd: 9.99, priceBdt: 1090, enabled: true},
];

export const WalletScreen: React.FC<WalletScreenProps> = ({
  language,
  currentUserId,
  wallet,
  transactions,
  onBack,
  onSimulateReceiveGift,
  onExchangeDiamonds,
  serverPackages,
  paymentContactConfig,
  manualPaymentRequests,
  onSubmitManualPayment,
}) => {
  const t = TRANSLATIONS[language];
  const contact = paymentContactConfig ?? DEFAULT_PAYMENT_CONTACT_CONFIG;
  const [txFilter, setTxFilter] = useState<'all' | TransactionType>('all');
  const [selectedPack, setSelectedPack] = useState<CurrencyPackage | null>(null);
  const [payMethod, setPayMethod] = useState<'bkash' | 'nagad'>('bkash');
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const activePacks =
    serverPackages && serverPackages.length > 0
      ? serverPackages.filter((p) => p.enabled)
      : FALLBACK_PACKS;

  const myPaymentRequests = (manualPaymentRequests ?? []).filter(
    (r) => r.userId === currentUserId
  );

  const filteredTx = transactions.filter(
    (tx) => txFilter === 'all' || tx.type === txFilter
  );

  const handleCopyNumber = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const activePaymentNumber =
    payMethod === 'bkash'
      ? contact.bkashPersonalNumber
      : contact.nagadPersonalNumber;

  const handleConfirmManualPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPack || submitting) return;
    setSubmitError(null);

    if (!onSubmitManualPayment) {
      setSubmitError(
        language === 'bn'
          ? 'সার্ভার সংযোগ পাওয়া যায়নি।'
          : 'Server payment submission unavailable.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitManualPayment({
        packageId: selectedPack.id,
        method: payMethod,
        senderNumber: senderNumber.trim(),
        transactionId: transactionId.trim(),
      });
      setFeedback(
        language === 'bn'
          ? `আপনার Transaction ID (${transactionId.trim().toUpperCase()}) জমা হয়েছে। Owner (${contact.ownerName}) যাচাই করে অনুমোদন দিলে আপনার Wallet-এ কয়েন যোগ হবে।`
          : `Transaction ID (${transactionId.trim().toUpperCase()}) submitted! Coins will be added once Owner (${contact.ownerName}) verifies and approves your payment.`
      );
      setSenderNumber('');
      setTransactionId('');
      setSelectedPack(null);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to submit Transaction ID.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConvert = () => {
    const ok = onExchangeDiamonds(100);
    if (!ok) {
      setFeedback(
        language === 'bn'
          ? 'রূপান্তরের জন্য কমপক্ষে ১০০ ডেমো ডায়মন্ড প্রয়োজন।'
          : 'At least 100 Demo Diamonds are required to convert.'
      );
      return;
    }
    setFeedback(
      language === 'bn'
        ? '১০০ ডায়মন্ড → ৮০ ডেমো কয়েনে রূপান্তর সম্পন্ন।'
        : 'Converted 100 Diamonds → 80 Demo Coins.'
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
            {t.walletTitle}
          </h1>
        </div>
        <span className="text-xs font-medium text-purple-800/75 flex items-center gap-1">
          <Lock className="w-3.5 h-3.5" />
          <span>{language === 'bn' ? 'সার্ভার-যাচাইকৃত' : 'Owner-Verified'}</span>
        </span>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-gradient-to-br from-pink-600 to-rose-500 text-white p-5 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-pink-100">
              {t.coinsLabel}
            </span>
            <Coins className="w-5 h-5 text-pink-100" />
          </div>
          <p className="font-mono-num text-3xl font-bold">
            {wallet.coins.toLocaleString()}
          </p>
          <p className="text-xs text-pink-100/90">
            {language === 'bn'
              ? 'গিফট পাঠানো ও স্টোর আইটেম সংগ্রহের জন্য'
              : 'Used for sending virtual gifts & store items'}
          </p>
        </div>

        <div className="rounded-3xl bg-gradient-to-br from-purple-700 to-indigo-700 text-white p-5 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-purple-100">
              {t.diamondsLabel}
            </span>
            <Gem className="w-5 h-5 text-purple-100" />
          </div>
          <p className="font-mono-num text-3xl font-bold">
            {wallet.diamonds.toLocaleString()}
          </p>
          <p className="text-xs text-purple-100/90">
            {language === 'bn'
              ? 'ভয়েস রুম ও পোস্টে গিফট পেলে জমা হয়'
              : 'Earned when supporters send gifts to you'}
          </p>
        </div>
      </div>

      {feedback && (
        <div className="rounded-2xl border border-pink-200 bg-pink-50 px-4 py-3 text-xs font-semibold text-pink-900">
          {feedback}
        </div>
      )}

      {/* Official bKash / Nagad Personal Numbers & WhatsApp Support */}
      <section className="rounded-2xl border border-pink-200/80 bg-gradient-to-br from-[#FFF6FA] to-[#FAF4FD] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm sm:text-base font-bold text-[#1E1128]">
              {language === 'bn'
                ? 'কয়েন কেনার পেমেন্ট নম্বর (Send Money)'
                : 'Official Coin Purchase Payment Numbers'}
            </h2>
            <p className="text-xs text-purple-900/75 mt-0.5">
              {language === 'bn'
                ? 'টাকা পাঠানোর পর নিচের প্যাকেজ সিলেক্ট করে Transaction ID জমা দিন। Owner অনুমোদন দিলে কয়েন যোগ হবে।'
                : 'Send Money to our bKash or Nagad Personal number, then select a pack and submit your Transaction ID for Owner verification.'}
            </p>
          </div>
          <a
            href={buildWhatsAppUrl(contact.whatsappNumber)}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-2 shrink-0 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>
              {language === 'bn'
                ? `WhatsApp যোগাযোগ (${contact.whatsappNumber})`
                : `WhatsApp Contact (${contact.whatsappNumber})`}
            </span>
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* bKash Personal */}
          <div className="rounded-xl border border-pink-200 bg-white p-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold text-pink-700 uppercase tracking-wide">
                bKash Personal
              </p>
              <p className="font-mono-num text-base font-bold text-[#1E1128] mt-0.5">
                {contact.bkashPersonalNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopyNumber('bkash', contact.bkashPersonalNumber)}
              className="min-h-[40px] px-3 rounded-xl border border-pink-200 bg-pink-50 text-pink-900 text-xs font-semibold flex items-center gap-1.5 hover:bg-pink-100 shrink-0"
            >
              {copiedKey === 'bkash' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'Copy Number' : 'Copy Number'}</span>
                </>
              )}
            </button>
          </div>

          {/* Nagad Personal */}
          <div className="rounded-xl border border-purple-200 bg-white p-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold text-purple-700 uppercase tracking-wide">
                Nagad Personal
              </p>
              <p className="font-mono-num text-base font-bold text-[#1E1128] mt-0.5">
                {contact.nagadPersonalNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopyNumber('nagad', contact.nagadPersonalNumber)}
              className="min-h-[40px] px-3 rounded-xl border border-purple-200 bg-purple-50 text-purple-900 text-xs font-semibold flex items-center gap-1.5 hover:bg-purple-100 shrink-0"
            >
              {copiedKey === 'nagad' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'Copy Number' : 'Copy Number'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Coin & Diamond Packages */}
      <section className="space-y-3">
        <div>
          <h2 className="font-display text-base font-bold text-[#1E1128]">
            {language === 'bn'
              ? 'কয়েন ও ডায়মন্ড প্যাকেজ কিনুন'
              : 'Buy Coin & Diamond Packages'}
          </h2>
          <p className="text-xs text-purple-900/65 mt-0.5">
            {language === 'bn'
              ? 'যেকোনো প্যাকেজে ট্যাপ করে আপনার bKash/Nagad Transaction ID জমা দিন।'
              : 'Tap any package to submit your bKash or Nagad Transaction ID for Owner approval.'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {activePacks.map((pack) => (
            <button
              key={pack.id}
              type="button"
              onClick={() => {
                setSubmitError(null);
                setSelectedPack(pack);
              }}
              className="rounded-2xl border border-purple-100 bg-white p-4 text-left hover:border-pink-400 transition-colors space-y-1.5"
            >
              <div
                className={`flex items-center gap-1.5 font-mono-num text-lg font-bold ${
                  pack.currency === 'diamonds' ? 'text-purple-700' : 'text-pink-600'
                }`}
              >
                {pack.currency === 'diamonds' ? (
                  <Gem className="w-4 h-4" />
                ) : (
                  <Coins className="w-4 h-4" />
                )}
                <span>{(pack.quantity + pack.bonusQuantity).toLocaleString()}</span>
              </div>
              <p className="text-xs font-semibold text-[#1E1128] font-mono-num">
                ৳{pack.priceBdt} · ${pack.priceUsd.toFixed(2)}
              </p>
              <p className="text-[11px] text-purple-800/70 truncate">
                {language === 'bn' ? pack.nameBn || pack.nameEn : pack.nameEn}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Submitted Manual Payment Requests Status */}
      {myPaymentRequests.length > 0 && (
        <section className="rounded-2xl border border-purple-100 bg-white overflow-hidden">
          <div className="p-4 border-b border-purple-100/80 flex items-center justify-between gap-2">
            <h2 className="font-display text-sm sm:text-base font-bold text-[#1E1128]">
              {language === 'bn'
                ? 'আপনার জমাকৃত পেমেন্ট অনুরোধ'
                : 'Your Submitted Payment Requests'}
            </h2>
            <span className="text-xs font-mono-num text-purple-900/65">
              {myPaymentRequests.length}
            </span>
          </div>
          <div className="divide-y divide-purple-100/80">
            {myPaymentRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs sm:text-sm font-bold text-[#1E1128]">
                    {req.quantity.toLocaleString()} {req.currency} · ৳{req.amountBdt} (
                    {req.method === 'bkash' ? 'bKash' : 'Nagad'})
                  </p>
                  <p className="text-[11px] font-mono-num text-purple-900/70">
                    TrxID: {req.transactionId} · From: {req.senderNumber} ·{' '}
                    {req.createdAt}
                  </p>
                  {req.reviewNote && (
                    <p className="text-[11px] text-purple-900/75">
                      {language === 'bn' ? 'মন্তব্য:' : 'Note:'} {req.reviewNote}
                    </p>
                  )}
                </div>
                <span
                  className={`text-xs font-semibold flex items-center gap-1 shrink-0 ${
                    req.status === 'approved'
                      ? 'text-emerald-700'
                      : req.status === 'rejected'
                        ? 'text-rose-700'
                        : 'text-amber-700'
                  }`}
                >
                  {req.status === 'approved' ? (
                    <Check className="w-4 h-4" />
                  ) : req.status === 'rejected' ? (
                    <XCircle className="w-4 h-4" />
                  ) : (
                    <Clock className="w-4 h-4" />
                  )}
                  <span>
                    {req.status === 'approved'
                      ? language === 'bn'
                        ? 'অনুমোদিত'
                        : 'Approved'
                      : req.status === 'rejected'
                        ? language === 'bn'
                          ? 'বাতিল'
                          : 'Rejected'
                        : language === 'bn'
                          ? 'Owner যাচাইয়ের অপেক্ষায়'
                          : 'Pending Owner Approval'}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Diamond Actions */}
      <div className="rounded-2xl border border-purple-100 bg-white p-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleConvert}
          className="min-h-[44px] px-4 rounded-xl bg-[#F8F4FA] border border-purple-200 text-purple-950 text-xs font-semibold flex items-center gap-2 hover:bg-purple-100/70"
        >
          <RefreshCw className="w-4 h-4 text-purple-700" />
          <span>{t.exchangeDiamondsBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onSimulateReceiveGift();
            setFeedback(
              language === 'bn'
                ? '+৮০ ডেমো ডায়মন্ড (গিফট প্রাপ্তি সিমুলেশন) যোগ হয়েছে।'
                : 'Simulated incoming Golden Mic gift (+80 Demo Diamonds).'
            );
          }}
          className="min-h-[44px] px-4 rounded-xl bg-pink-50 border border-pink-200 text-pink-900 text-xs font-semibold flex items-center gap-2 hover:bg-pink-100"
        >
          <Sparkles className="w-4 h-4 text-pink-600" />
          <span>
            {language === 'bn'
              ? 'গিফট প্রাপ্তি ডেমো (+৮০ ডায়মন্ড)'
              : 'Simulate Received Gift (+80 Diamonds)'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setWithdrawModalOpen(true)}
          className="min-h-[44px] px-4 rounded-xl border border-purple-200 text-purple-900/75 text-xs font-semibold hover:bg-purple-50"
        >
          {t.withdrawPreviewBtn}
        </button>
      </div>

      {/* Transaction History */}
      <section className="rounded-2xl border border-purple-100 bg-white overflow-hidden">
        <div className="p-4 border-b border-purple-100/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-[#1E1128]">
            {t.txHistoryTitle}
          </h2>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                {id: 'all', labelEn: 'All', labelBn: 'সব'},
                {id: 'gift_sent', labelEn: 'Sent', labelBn: 'প্রদত্ত'},
                {id: 'gift_received', labelEn: 'Received', labelBn: 'প্রাপ্ত'},
                {id: 'demo_topup', labelEn: 'Top-Ups', labelBn: 'টপ-আপ'},
                {id: 'store_purchase', labelEn: 'Store', labelBn: 'স্টোর'},
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTxFilter(tab.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  txFilter === tab.id
                    ? 'bg-gradient-to-r from-pink-600 to-purple-700 text-white'
                    : 'bg-[#F8F4FA] text-purple-950/75 hover:bg-purple-100/70'
                }`}
              >
                {language === 'bn' ? tab.labelBn : tab.labelEn}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-purple-100/80">
          {filteredTx.length === 0 ? (
            <p className="p-6 text-center text-xs text-purple-900/60">
              {language === 'bn' ? 'কোনো লেনদেন পাওয়া যায়নি' : 'No transactions found'}
            </p>
          ) : (
            filteredTx.map((tx) => {
              const isCredit = tx.amount > 0;
              return (
                <div
                  key={tx.id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isCredit
                          ? 'bg-purple-50 text-purple-700'
                          : 'bg-pink-50 text-pink-600'
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="w-5 h-5" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#1E1128] truncate">
                        {language === 'bn' ? tx.titleBn : tx.titleEn}
                      </p>
                      <p className="text-[11px] text-purple-900/60 truncate">
                        {tx.timestamp} · {tx.referenceCode}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono-num text-xs sm:text-sm font-bold shrink-0 ${
                      isCredit ? 'text-purple-700' : 'text-pink-700'
                    }`}
                  >
                    {isCredit ? '+' : ''}
                    {tx.amount.toLocaleString()}{' '}
                    {tx.currency === 'coins' ? t.coinsLabel : t.diamondsLabel}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* bKash / Nagad Personal Payment & Transaction ID Submission Sheet */}
      <BottomSheet
        open={selectedPack !== null}
        onClose={() => setSelectedPack(null)}
        title={
          language === 'bn'
            ? 'bKash / Nagad পেমেন্ট জমা দিন'
            : 'Submit bKash / Nagad Payment'
        }
      >
        {selectedPack && (
          <form onSubmit={handleConfirmManualPayment} className="space-y-4">
            <div className="rounded-2xl border border-purple-200 bg-[#FAF6FD] p-3.5 flex items-start gap-2.5 text-xs text-purple-950">
              <ShieldCheck className="w-4 h-4 text-pink-600 shrink-0 mt-0.5" />
              <p>
                {language === 'bn'
                  ? `টাকা পাঠানোর পর নিচে Transaction ID জমা দিন। Owner (${contact.ownerName}) যাচাই করে অনুমোদন দিলে তবেই আপনার Wallet-এ কয়েন যোগ হবে।`
                  : `Send Money first, then submit your Transaction ID below. Coins will only be added after Owner (${contact.ownerName}) verifies and approves your payment.`}
              </p>
            </div>

            <div className="rounded-2xl bg-[#FAF6FD] border border-purple-100 p-4 flex items-center justify-between">
              <span className="text-sm font-bold text-[#1E1128]">
                {(selectedPack.quantity + selectedPack.bonusQuantity).toLocaleString()}{' '}
                {selectedPack.currency === 'diamonds' ? t.diamondsLabel : t.coinsLabel}
              </span>
              <span className="text-sm font-mono-num font-bold text-pink-700">
                ৳{selectedPack.priceBdt} (${selectedPack.priceUsd.toFixed(2)})
              </span>
            </div>

            {/* Method Selector */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPayMethod('bkash')}
                className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold ${
                  payMethod === 'bkash'
                    ? 'border-pink-600 bg-pink-50 text-pink-900'
                    : 'border-purple-100 bg-white text-purple-950'
                }`}
              >
                bKash Personal
              </button>
              <button
                type="button"
                onClick={() => setPayMethod('nagad')}
                className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold ${
                  payMethod === 'nagad'
                    ? 'border-purple-600 bg-purple-50 text-purple-950'
                    : 'border-purple-100 bg-white text-purple-950'
                }`}
              >
                Nagad Personal
              </button>
            </div>

            {/* Selected Personal Number with Copy Button */}
            <div className="rounded-xl border border-pink-200 bg-pink-50/60 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-purple-900/75">
                  {payMethod === 'bkash' ? 'bKash Personal' : 'Nagad Personal'}{' '}
                  {language === 'bn' ? 'নম্বর (Send Money)' : 'Number (Send Money)'}
                </p>
                <p className="font-mono-num text-base font-bold text-[#1E1128]">
                  {activePaymentNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopyNumber('modal-pay', activePaymentNumber)}
                className="min-h-[40px] px-3 rounded-xl bg-white border border-pink-200 text-pink-900 text-xs font-semibold flex items-center gap-1.5"
              >
                {copiedKey === 'modal-pay' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{language === 'bn' ? 'কপি হয়েছে' : 'Copied'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{language === 'bn' ? 'Copy Number' : 'Copy Number'}</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#1E1128] mb-1">
                  {language === 'bn'
                    ? 'আপনার যে নম্বর থেকে টাকা পাঠিয়েছেন'
                    : 'Your Sender Phone Number'}
                </label>
                <input
                  type="tel"
                  required
                  value={senderNumber}
                  onChange={(e) => setSenderNumber(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-11 px-3.5 rounded-xl border border-purple-200 text-sm font-mono-num focus:outline-none focus:border-pink-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E1128] mb-1">
                  {language === 'bn' ? 'Transaction ID (TrxID)' : 'Transaction ID (TrxID)'}
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="e.g. BKA9X23M10"
                  className="w-full h-11 px-3.5 rounded-xl border border-purple-200 text-sm font-mono-num uppercase focus:outline-none focus:border-pink-500"
                />
              </div>
            </div>

            {submitError && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <CreditCard className="w-4 h-4" />
              <span>
                {submitting
                  ? language === 'bn'
                    ? 'জমা হচ্ছে...'
                    : 'Submitting...'
                  : language === 'bn'
                    ? 'Transaction ID জমা দিন'
                    : 'Submit Transaction ID'}
              </span>
            </button>

            <a
              href={buildWhatsAppUrl(contact.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[42px] rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs font-semibold flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                {language === 'bn'
                  ? `সাহায্যের জন্য WhatsApp করুন (${contact.whatsappNumber})`
                  : `Need help? WhatsApp (${contact.whatsappNumber})`}
              </span>
            </a>
          </form>
        )}
      </BottomSheet>

      {/* Withdrawal Disabled Info Modal */}
      <BottomSheet
        open={withdrawModalOpen}
        onClose={() => setWithdrawModalOpen(false)}
        title={t.withdrawPreviewBtn}
      >
        <div className="space-y-4">
          <DemoNoticeBanner
            title={language === 'bn' ? 'পেআউট বন্ধ রয়েছে' : 'Payouts Disabled'}
            body={t.withdrawDisabledReason}
          />
          <button
            type="button"
            onClick={() => setWithdrawModalOpen(false)}
            className="w-full min-h-[46px] rounded-xl bg-[#F8F4FA] text-purple-950 text-sm font-semibold"
          >
            {t.close}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
};
