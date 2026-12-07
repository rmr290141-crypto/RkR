import React, {useEffect, useState} from 'react';
import {ArrowLeft, KeyRound, Lock, ShieldCheck, UserCog} from 'lucide-react';
import type {Language} from '../../types/app.ts';
import type {AdminSessionInfo} from '../../types/admin.ts';
import {ADMIN_TRANSLATIONS} from '../../i18n/adminTranslations.ts';
import {adminApi} from '../../services/adminApi.ts';

interface AdminAuthScreenProps {
  language: Language;
  onToggleLanguage: (lang: Language) => void;
  onBackToApp: () => void;
  onAuthenticated: (token: string, session: AdminSessionInfo) => void;
}

export const AdminAuthScreen: React.FC<AdminAuthScreenProps> = ({
  language,
  onToggleLanguage,
  onBackToApp,
  onAuthenticated,
}) => {
  const t = ADMIN_TRANSLATIONS[language];
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [ownerConfigured, setOwnerConfigured] = useState(false);
  const [envPasscodeActive, setEnvPasscodeActive] = useState(false);

  const [loginMode, setLoginMode] = useState<'owner' | 'staff'>('owner');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [ownerPasscode, setOwnerPasscode] = useState('');
  const [staffUsername, setStaffUsername] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminApi
      .getAuthStatus()
      .then((res) => {
        if (!active) return;
        setOwnerConfigured(res.ownerConfigured);
        setEnvPasscodeActive(res.envPasscodeActive);
      })
      .catch((err: Error) => {
        if (!active) return;
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleBootstrapOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (setupPassword.length < 8) {
      setError(
        language === 'bn'
          ? 'ওনার পাসওয়ার্ড অন্তত ৮ অক্ষরের হতে হবে।'
          : 'Owner password must be at least 8 characters.'
      );
      return;
    }
    if (setupPassword !== setupConfirm) {
      setError(
        language === 'bn'
          ? 'পাসওয়ার্ড দুটি মিলছে না।'
          : 'Passwords do not match.'
      );
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await adminApi.bootstrapOwner(setupPassword);
      onAuthenticated(res.token, res.session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Setup failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res =
        loginMode === 'owner'
          ? await adminApi.loginOwner(ownerPasscode)
          : await adminApi.loginStaff(staffUsername, staffPassword);
      onAuthenticated(res.token, res.session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBFE] text-[#1E1128] flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-md w-full mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToApp}
          className="min-h-[44px] px-3 -ml-2 rounded-xl text-xs font-semibold text-purple-950 hover:bg-purple-50 flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backToApp}</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleLanguage(language === 'en' ? 'bn' : 'en')}
          className="min-h-[40px] px-3 rounded-xl border border-purple-200 bg-white text-xs font-semibold text-purple-950"
        >
          {language === 'en' ? 'বাংলা' : 'EN'}
        </button>
      </div>

      <div className="max-w-md w-full mx-auto my-auto py-8">
        <div className="rounded-3xl border border-purple-100 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-600 to-purple-700 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[#1E1128]">
                {t.portalTitle}
              </h1>
              <p className="text-xs text-purple-900/70">{t.portalSubtitle}</p>
            </div>
          </div>

          {loadingStatus ? (
            <div className="py-8 text-center text-xs text-purple-900/70">
              {language === 'bn' ? 'সার্ভার যাচাই হচ্ছে...' : 'Checking server authorization status...'}
            </div>
          ) : !ownerConfigured ? (
            <form onSubmit={handleBootstrapOwner} className="space-y-4">
              <div className="rounded-2xl border border-purple-200 bg-[#F8F3FC] p-3.5 space-y-1">
                <p className="text-xs font-bold text-purple-950">{t.ownerClaimTitle}</p>
                <p className="text-xs text-purple-900/80 leading-relaxed">
                  {t.ownerClaimDesc}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-purple-950 mb-1.5">
                  {t.passwordLabel} (min 8 chars)
                </label>
                <input
                  type="password"
                  value={setupPassword}
                  onChange={(e) => setSetupPassword(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl border border-purple-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                  placeholder="••••••••"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-purple-950 mb-1.5">
                  {language === 'bn' ? 'পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm Owner Password'}
                </label>
                <input
                  type="password"
                  value={setupConfirm}
                  onChange={(e) => setSetupConfirm(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl border border-purple-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                  placeholder="••••••••"
                />
              </div>

              {error && (
                <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60"
              >
                {submitting ? '...' : t.ownerClaimBtn}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F8F4FA]">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('owner');
                    setError(null);
                  }}
                  className={`min-h-[40px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    loginMode === 'owner'
                      ? 'bg-white text-[#1E1128] shadow-sm'
                      : 'text-purple-900/70'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5 text-pink-600" />
                  <span>{t.ownerModeTab}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('staff');
                    setError(null);
                  }}
                  className={`min-h-[40px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    loginMode === 'staff'
                      ? 'bg-white text-[#1E1128] shadow-sm'
                      : 'text-purple-900/70'
                  }`}
                >
                  <UserCog className="w-3.5 h-3.5 text-purple-700" />
                  <span>{t.staffModeTab}</span>
                </button>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                {loginMode === 'owner' ? (
                  <div>
                    <label className="block text-xs font-semibold text-purple-950 mb-1.5">
                      {t.passcodeLabel}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-purple-500 absolute left-3.5 top-4" />
                      <input
                        type="password"
                        value={ownerPasscode}
                        onChange={(e) => setOwnerPasscode(e.target.value)}
                        className="w-full h-12 pl-10 pr-4 rounded-xl border border-purple-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                        placeholder="••••••••"
                      />
                    </div>
                    <p className="text-[11px] text-purple-900/60 mt-1.5">
                      {envPasscodeActive
                        ? language === 'bn'
                          ? 'সার্ভার এনভায়রনমেন্ট ADMIN_OWNER_PASSCODE দ্বারা সুরক্ষিত।'
                          : 'Verified against server ADMIN_OWNER_PASSCODE.'
                        : language === 'bn'
                          ? 'ক্লেইম করা ওনার পাসওয়ার্ডের সাথে সার্ভারে যাচাই হবে।'
                          : 'Verified against server-side scrypt owner hash.'}
                    </p>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-purple-950 mb-1.5">
                        {t.usernameLabel}
                      </label>
                      <input
                        type="text"
                        value={staffUsername}
                        onChange={(e) => setStaffUsername(e.target.value)}
                        className="w-full h-12 px-4 rounded-xl border border-purple-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                        placeholder="e.g. mod.farhan"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-purple-950 mb-1.5">
                        {t.passwordLabel}
                      </label>
                      <input
                        type="password"
                        value={staffPassword}
                        onChange={(e) => setStaffPassword(e.target.value)}
                        className="w-full h-12 px-4 rounded-xl border border-purple-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                        placeholder="••••••••"
                      />
                    </div>
                  </>
                )}

                {error && (
                  <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? '...' : t.signInBtn}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-[11px] text-purple-900/55">
        Sobar Jan · Server-Enforced RBAC & Audit Protection
      </p>
    </div>
  );
};
