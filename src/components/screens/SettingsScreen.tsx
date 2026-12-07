import React, {useState} from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Globe,
  KeyRound,
  LogOut,
  Mail,
  MessageCircle,
  Radio,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import {Language, SecuritySettings} from '../../types/app';
import type {PaymentContactConfig} from '../../types/admin';
import {TRANSLATIONS} from '../../i18n/translations';
import {rtcSignalingPreview} from '../../services/apiContract';
import {
  DEFAULT_PAYMENT_CONTACT_CONFIG,
  buildMailtoUrl,
  buildWhatsAppUrl,
} from '../../utils/contactLinks';

interface SettingsScreenProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  settings: SecuritySettings;
  onUpdateSettings: (next: SecuritySettings) => void;
  onBack: () => void;
  onSignOut: () => void;
  onOpenAdminPortal?: () => void;
  paymentContactConfig?: PaymentContactConfig;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  language,
  onChangeLanguage,
  settings,
  onUpdateSettings,
  onBack,
  onSignOut,
  onOpenAdminPortal,
  paymentContactConfig,
}) => {
  const t = TRANSLATIONS[language];
  const contact = paymentContactConfig ?? DEFAULT_PAYMENT_CONTACT_CONFIG;
  const [pwNote, setPwNote] = useState(false);
  const [copiedMail, setCopiedMail] = useState(false);

  const toggleKey = (key: keyof Pick<
    SecuritySettings,
    | 'twoFactorPreview'
    | 'showVisitorHistory'
    | 'showOnlineStatus'
    | 'pushNotifications'
    | 'giftSoundEffects'
  >) => {
    onUpdateSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  return (
    <div className="space-y-5">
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
          {t.settingsTitle}
        </h1>
      </div>

      {/* Language Selector */}
      <section className="rounded-2xl border border-purple-100 bg-white p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <Globe className="w-4 h-4 text-pink-600" />
          <h2 className="font-display text-sm font-bold text-[#1E1128]">
            {t.languageLabel}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onChangeLanguage('en')}
            className={`min-h-[48px] px-4 rounded-xl border text-sm font-semibold transition-colors ${
              language === 'en'
                ? 'border-pink-600 bg-pink-50 text-pink-900'
                : 'border-purple-100 bg-[#FAF7FC] text-purple-950'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onChangeLanguage('bn')}
            className={`min-h-[48px] px-4 rounded-xl border text-sm font-semibold transition-colors ${
              language === 'bn'
                ? 'border-pink-600 bg-pink-50 text-pink-900'
                : 'border-purple-100 bg-[#FAF7FC] text-purple-950'
            }`}
          >
            বাংলা (Bengali)
          </button>
        </div>
      </section>

      {/* Privacy Controls */}
      <section className="rounded-2xl border border-purple-100 bg-white p-5 space-y-4">
        <h2 className="font-display text-sm font-bold text-[#1E1128]">
          {t.privacyLabel}
        </h2>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-[#1E1128]">
                {language === 'bn' ? 'কে আপনাকে মেসেজ পাঠাতে পারবে' : 'Who can message you'}
              </p>
              <p className="text-xs text-purple-900/65">
                {language === 'bn'
                  ? 'অপরিচিত মেসেজ রিকোয়েস্ট নিয়ন্ত্রণ করুন'
                  : 'Control direct message requests'}
              </p>
            </div>
            <select
              value={settings.allowMessagesFrom}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  allowMessagesFrom: e.target.value as SecuritySettings['allowMessagesFrom'],
                })
              }
              className="h-10 px-3 rounded-xl border border-purple-200 bg-white text-xs font-semibold"
            >
              <option value="everyone">Everyone</option>
              <option value="friends">Friends</option>
              <option value="family">Family Only</option>
            </select>
          </div>

          {[
            {
              key: 'showVisitorHistory' as const,
              en: 'Show Profile Visitor History',
              bn: 'প্রোফাইল ভিজিটর তালিকা দেখান',
            },
            {
              key: 'showOnlineStatus' as const,
              en: 'Show Active Status in Rooms',
              bn: 'রুমে সক্রিয় অবস্থান দেখান',
            },
            {
              key: 'pushNotifications' as const,
              en: 'Gift & Room Alerts',
              bn: 'গিফট ও রুম নোটিফিকেশন',
            },
          ].map((row) => (
            <div key={row.key} className="flex items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-semibold text-[#1E1128]">
                {language === 'bn' ? row.bn : row.en}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings[row.key]}
                onClick={() => toggleKey(row.key)}
                className={`w-12 h-7 rounded-full p-1 transition-colors ${
                  settings[row.key] ? 'bg-pink-600' : 'bg-purple-200'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    settings[row.key] ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Security & Sessions */}
      <section className="rounded-2xl border border-purple-100 bg-white p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-purple-700" />
          <h2 className="font-display text-sm font-bold text-[#1E1128]">
            {t.securityLabel}
          </h2>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs sm:text-sm font-semibold text-[#1E1128]">
              {language === 'bn'
                ? '২-ধাপ নিরাপত্তা যাচাই (প্রিভিউ)'
                : 'Two-Factor Authentication (Preview)'}
            </p>
            <p className="text-xs text-purple-900/65">
              {language === 'bn'
                ? 'ব্যাকএন্ড Auth চালু হলে OTP/Passkey যুক্ত হবে'
                : 'Connects to OTP / Passkey backend once Auth API is live'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.twoFactorPreview}
            onClick={() => toggleKey('twoFactorPreview')}
            className={`w-12 h-7 rounded-full p-1 transition-colors ${
              settings.twoFactorPreview ? 'bg-purple-700' : 'bg-purple-200'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                settings.twoFactorPreview ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="rounded-xl bg-[#FAF6FD] border border-purple-100 p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 text-purple-700" />
            <div>
              <p className="text-xs font-semibold text-[#1E1128]">
                Current Demo Session · Browser / Android Web
              </p>
              <p className="text-[11px] text-purple-900/65">
                Demo preview only — no active server token stored
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPwNote((v) => !v)}
          className="min-h-[44px] px-4 rounded-xl border border-purple-200 text-xs font-semibold text-purple-950 flex items-center gap-2 hover:bg-purple-50"
        >
          <KeyRound className="w-4 h-4 text-pink-600" />
          <span>
            {language === 'bn' ? 'পাসওয়ার্ড পরিবর্তন (ডেমো)' : 'Change Password (Demo)'}
          </span>
        </button>

        {pwNote && (
          <p className="text-xs text-purple-900/75 bg-pink-50 border border-pink-100 rounded-xl p-3">
            {language === 'bn'
              ? 'আসল পাসওয়ার্ড পরিবর্তনের জন্য নিরাপদ সার্ভার-সাইড Auth (JWT/OAuth) প্রয়োজন।'
              : 'Password updates require a live backend authentication endpoint.'}
          </p>
        )}
      </section>

      {/* Future Backend & Real-Time Architecture */}
      <section className="rounded-2xl border border-purple-100 bg-white p-5 space-y-2.5">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-pink-600" />
          <h2 className="font-display text-sm font-bold text-[#1E1128]">
            {t.architectureLabel}
          </h2>
        </div>
        <p className="text-xs text-purple-900/75 leading-relaxed">
          {language === 'bn'
            ? 'রিয়েল-টাইম ভয়েস রুম, অডিও কল ও ভিডিও কলের জন্য WebRTC সিগন্যালিং কন্ট্রাক্ট এবং সার্ভার-নিয়ন্ত্রিত ওয়ালেট লেজার আর্কিটেকচার প্রস্তুত রয়েছে।'
            : `Signaling transport: ${rtcSignalingPreview.transport}. Features ready for SFU/TURN connection: ${rtcSignalingPreview.supportedFeatures.join(', ')}. Wallet ledger enforces client-side immutability.`}
        </p>
      </section>

      {/* Owner & Official WhatsApp Support */}
      <section className="rounded-2xl border border-emerald-200/80 bg-white p-5 space-y-3.5">
        <div className="flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-pink-600" />
          <h2 className="font-display text-sm font-bold text-[#1E1128]">
            {language === 'bn'
              ? 'অনার তথ্য ও অফিসিয়াল যোগাযোগ'
              : 'Owner & Official Support Contact'}
          </h2>
        </div>

        <div className="rounded-xl bg-[#FAF6FD] border border-purple-100 p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-purple-900/70">
              {language === 'bn' ? 'অনার নাম' : 'Owner Name'}
            </span>
            <span className="font-bold text-[#1E1128]">{contact.ownerName}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-purple-900/70">
              {language === 'bn' ? 'অনার জিমেইল' : 'Owner Gmail'}
            </span>
            <div className="flex items-center gap-2">
              <a
                href={buildMailtoUrl(contact.ownerGmail)}
                className="font-mono-num font-semibold text-pink-700 hover:underline flex items-center gap-1"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{contact.ownerGmail}</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(contact.ownerGmail).catch(() => {});
                  setCopiedMail(true);
                  window.setTimeout(() => setCopiedMail(false), 1600);
                }}
                className="p-1.5 rounded-lg border border-purple-200 bg-white text-purple-900"
                aria-label="Copy Gmail"
              >
                {copiedMail ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>
        </div>

        <a
          href={buildWhatsAppUrl(contact.whatsappNumber)}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[46px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span>
            {language === 'bn'
              ? `WhatsApp Contact (${contact.whatsappNumber})`
              : `WhatsApp Contact (${contact.whatsappNumber})`}
          </span>
        </a>
      </section>

      {onOpenAdminPortal && (
        <section className="rounded-2xl border border-purple-200 bg-[#F8F3FC] p-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-bold text-[#1E1128]">
              {language === 'bn' ? 'সুপার অ্যাডমিন প্যানেল' : 'Owner & Super Admin Panel'}
            </h2>
            <p className="text-xs text-purple-900/70 mt-0.5">
              {language === 'bn'
                ? 'সার্ভার-সুরক্ষিত ওনার এবং মডারেটর কনসোল খুলুন'
                : 'Server-protected owner & operations console'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAdminPortal}
            className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold shrink-0"
          >
            {language === 'bn' ? 'খুলুন' : 'Open Console'}
          </button>
        </section>
      )}

      <button
        type="button"
        onClick={onSignOut}
        className="w-full min-h-[48px] rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-rose-100 transition-colors"
      >
        <LogOut className="w-4 h-4" />
        <span>{t.signOutBtn}</span>
      </button>
    </div>
  );
};
