import React, {useState} from 'react';
import {Globe, Lock, Mic, ShieldCheck, UserPlus} from 'lucide-react';
import {Language} from '../../types/app';
import {TRANSLATIONS} from '../../i18n/translations';
import {HERO_LOUNGE_IMAGE} from '../../data/demoData';
import {ProfilePhotoPicker, loadSavedProfilePhoto} from '../ui/ProfilePhotoPicker';

interface AuthScreenProps {
  language: Language;
  onToggleLanguage: (lang: Language) => void;
  onCompleteDemoAuth: (payload: {
    mode: 'login' | 'register' | 'preset';
    name?: string;
    country?: string;
    avatarUrl?: string;
  }) => void;
  onOpenAdminPortal?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  language,
  onToggleLanguage,
  onCompleteDemoAuth,
  onOpenAdminPortal,
}) => {
  const t = TRANSLATIONS[language];
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('aria.dhaka@example.com');
  const [password, setPassword] = useState('••••••••••');
  const [name, setName] = useState('');
  const [country, setCountry] = useState('Dhaka, Bangladesh');
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(() =>
    loadSavedProfilePhoto()
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setError(
        language === 'bn'
          ? 'অনুগ্রহ করে ইমেইল/নম্বর এবং পাসওয়ার্ড দিন।'
          : 'Please enter your email or phone and password.'
      );
      return;
    }
    if (mode === 'register' && name.trim().length < 2) {
      setError(
        language === 'bn'
          ? 'অনুগ্রহ করে প্রদর্শন নাম লিখুন।'
          : 'Please enter a display name (at least 2 characters).'
      );
      return;
    }
    setError(null);
    onCompleteDemoAuth({
      mode,
      name: mode === 'register' ? name.trim() : undefined,
      country: mode === 'register' ? country.trim() || 'Dhaka, Bangladesh' : undefined,
      avatarUrl: mode === 'register' ? photoPreview : undefined,
    });
  };

  return (
    <div className="min-h-screen bg-[#FDFBFE] text-[#1E1128] flex flex-col lg:grid lg:grid-cols-12">
      {/* Visual Spotlight Panel */}
      <div className="relative lg:col-span-6 min-h-[240px] lg:min-h-screen overflow-hidden bg-purple-950">
        <img
          src={HERO_LOUNGE_IMAGE}
          alt="Sobar Jan Voice Lounge"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1E1128]/95 via-[#3B1254]/55 to-[#1E1128]/35" />

        <div className="relative z-10 h-full flex flex-col justify-between p-6 sm:p-10 lg:p-14 text-white">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center shadow-lg">
                <Mic className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-display text-lg font-bold leading-tight">
                  Sobar Jan · সবার জান
                </p>
                <p className="text-xs text-pink-200/90">
                  {language === 'bn'
                    ? 'আন্তর্জাতিক ভয়েস ও সোশ্যাল কমিউনিটি'
                    : 'International Voice & Social Network'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/15 backdrop-blur-md">
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  language === 'en'
                    ? 'bg-white text-[#1E1128]'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onToggleLanguage('bn')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  language === 'bn'
                    ? 'bg-white text-[#1E1128]'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                বাংলা
              </button>
            </div>
          </div>

          <div className="mt-10 lg:mt-0 max-w-lg">
            <h1 className="font-display text-2xl sm:text-4xl font-bold leading-tight">
              {language === 'bn'
                ? 'কণ্ঠের উষ্ণতায় বিশ্বজুড়ে বন্ধু ও পরিবারের সাথে যুক্ত থাকুন।'
                : 'Warm voice rooms, cultural stories, and global friendships.'}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-purple-100/90 leading-relaxed">
              {t.loginSubtitle}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-pink-100/90">
              <span>{language === 'bn' ? 'লাইভ ভয়েস রুম' : 'Live Voice Rooms'}</span>
              <span aria-hidden="true">·</span>
              <span>{language === 'bn' ? 'ভার্চুয়াল গিফট' : 'Virtual Gifts'}</span>
              <span aria-hidden="true">·</span>
              <span>{language === 'bn' ? 'বাংলা ও ইংরেজি' : 'Bengali & English'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Form Panel */}
      <div className="lg:col-span-6 flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#1E1128]">
              {mode === 'login' ? t.loginTitle : t.registerTitle}
            </h2>
            <p className="mt-1.5 text-sm text-purple-900/70">
              {t.authDemoNote}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-purple-950 mb-1.5">
                    {t.fullName}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Tasnim Ahmed"
                    className="w-full h-12 px-4 rounded-xl border border-purple-200 bg-white text-sm text-[#1E1128] focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-purple-950 mb-1.5">
                    {t.countryLabel}
                  </label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-purple-500 absolute left-3.5 top-4" />
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full h-12 pl-10 pr-4 rounded-xl border border-purple-200 bg-white text-sm text-[#1E1128] focus:outline-none focus:ring-2 focus:ring-pink-500"
                    />
                  </div>
                </div>
                <ProfilePhotoPicker
                  compact
                  language={language}
                  currentPhotoUrl={photoPreview}
                  onPhotoChange={setPhotoPreview}
                />
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-purple-950 mb-1.5">
                {t.emailOrPhone}
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full h-12 px-4 rounded-xl border border-purple-200 bg-white text-sm text-[#1E1128] focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-purple-950 mb-1.5">
                {t.password}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-purple-500 absolute left-3.5 top-4" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-12 pl-10 pr-4 rounded-xl border border-purple-200 bg-white text-sm text-[#1E1128] focus:outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] transition-all shadow-md shadow-pink-600/20"
            >
              {mode === 'register' && <UserPlus className="w-4 h-4" />}
              <span>{mode === 'login' ? t.signInBtn : t.createAccountBtn}</span>
            </button>
          </form>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-purple-100" />
            <span className="shrink mx-3 text-xs text-purple-900/50">
              {language === 'bn' ? 'অথবা' : 'or'}
            </span>
            <div className="flex-grow border-t border-purple-100" />
          </div>

          <button
            type="button"
            onClick={() => onCompleteDemoAuth({mode: 'preset'})}
            className="w-full h-12 rounded-xl border border-purple-200 bg-[#F8F4FA] text-purple-950 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-purple-100/70 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-pink-600" />
            <span>{t.continueDemoBtn}</span>
          </button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError(null);
              }}
              className="min-h-[44px] px-3 text-sm font-medium text-pink-700 hover:text-purple-800 transition-colors"
            >
              {mode === 'login' ? t.switchToRegister : t.switchToLogin}
            </button>
          </div>

          {onOpenAdminPortal && (
            <div className="pt-2 border-t border-purple-100 text-center">
              <button
                type="button"
                onClick={onOpenAdminPortal}
                className="min-h-[40px] px-3 text-xs font-semibold text-purple-900/70 hover:text-pink-700 transition-colors"
              >
                {language === 'bn'
                  ? 'ওনার ও সুপার অ্যাডমিন কনসোল'
                  : 'Owner & Super Admin Console'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
