import React, {useState} from 'react';
import {
  Globe,
  Lock,
  Megaphone,
  Plus,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import type {Language} from '../../../types/app.ts';
import type {
  AdminPermission,
  AdminRole,
  AdminStaffMember,
  AppAnnouncement,
  AppPlatformConfig,
  AuditLogEntry,
} from '../../../types/admin.ts';
import {ADMIN_TRANSLATIONS} from '../../../i18n/adminTranslations.ts';

const PERMISSION_LABELS: Record<AdminPermission, {en: string; bn: string}> = {
  manage_users: {en: 'Manage Users & Reports', bn: 'ইউজার ও অভিযোগ'},
  manage_balances: {en: 'Manage User Coins & Diamonds', bn: 'কয়েন ও ডায়মন্ড ব্যালেন্স'},
  manage_packages: {en: 'Packages & Pricing', bn: 'প্যাকেজ ও মূল্য'},
  manage_vip_rewards: {en: 'Levels, Gifts & Store', bn: 'লেভেল, গিফট ও স্টোর'},
  manage_memberships: {en: 'VIP & SVIP Memberships', bn: 'ভিআইপি ও এসভিআইপি নিয়ন্ত্রণ'},
  manage_rooms: {en: 'Moderate Live Rooms', bn: 'লাইভ রুম নিয়ন্ত্রণ'},
  manage_announcements: {en: 'Announcements', bn: 'ঘোষণা প্রকাশ'},
  view_analytics: {en: 'View Analytics', bn: 'অ্যানালিটিক্স দেখা'},
};

interface AdminTeamSectionProps {
  language: Language;
  isOwner: boolean;
  staff: AdminStaffMember[];
  onCreateStaff: (payload: {
    username: string;
    displayName: string;
    role: Exclude<AdminRole, 'owner'>;
    password: string;
    permissions: AdminPermission[];
  }) => Promise<void>;
  onUpdateStaff: (
    staffId: string,
    permissions: AdminPermission[],
    active: boolean
  ) => Promise<void>;
}

export const AdminTeamSection: React.FC<AdminTeamSectionProps> = ({
  language,
  isOwner,
  staff,
  onCreateStaff,
  onUpdateStaff,
}) => {
  const t = ADMIN_TRANSLATIONS[language];
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<Exclude<AdminRole, 'owner'>>('moderator');
  const [password, setPassword] = useState('');
  const [perms, setPerms] = useState<AdminPermission[]>(['manage_users', 'manage_rooms']);
  const [error, setError] = useState<string | null>(null);

  if (!isOwner) {
    return (
      <div className="rounded-2xl border border-purple-200 bg-[#F8F3FC] p-6 text-center space-y-2">
        <Lock className="w-8 h-8 text-purple-700 mx-auto" />
        <h2 className="font-display text-base font-bold text-[#1E1128]">
          {t.ownerOnlyTag}
        </h2>
        <p className="text-xs text-purple-900/75 max-w-md mx-auto">
          {language === 'bn'
            ? 'শুধুমাত্র ওনার সুপার অ্যাডমিন নতুন অ্যাডমিন বা মডারেটর তৈরি ও অনুমতি পরিবর্তন করতে পারবেন।'
            : 'Creating assistant admins/moderators and managing permissions is restricted to the Owner Super Admin.'}
        </p>
      </div>
    );
  }

  const toggleFormPerm = (perm: AdminPermission) => {
    setPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await onCreateStaff({
        username,
        displayName,
        role,
        password,
        permissions: perms,
      });
      setUsername('');
      setDisplayName('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create staff account');
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-purple-100 bg-white p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-pink-600" />
          <h2 className="font-display text-base font-bold text-[#1E1128]">
            {t.createStaffBtn}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Username (e.g. mod.farhan)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="h-11 px-3 rounded-xl border border-purple-200 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Display Name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="h-11 px-3 rounded-xl border border-purple-200 text-sm"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as Exclude<AdminRole, 'owner'>)}
            className="h-11 px-3 rounded-xl border border-purple-200 bg-white text-sm"
          >
            <option value="assistant_admin">Assistant Admin</option>
            <option value="moderator">Moderator</option>
          </select>
          <input
            type="password"
            required
            minLength={6}
            placeholder="Initial Password (min 6)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 px-3 rounded-xl border border-purple-200 text-sm"
          />
        </div>

        <div>
          <p className="text-xs font-semibold text-purple-950 mb-2">
            {language === 'bn'
              ? 'অনুমতি নির্বাচন করুন (আর্থিক রিফান্ড ও সিকিউরিটি শুধুমাত্র ওনারের জন্য)'
              : 'Assign Permissions (Critical financial refunds & team security remain Owner-Only)'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {(Object.keys(PERMISSION_LABELS) as AdminPermission[]).map((perm) => (
              <label
                key={perm}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-purple-100 bg-[#FAF6FD] flex items-center gap-2.5 text-xs font-medium cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={perms.includes(perm)}
                  onChange={() => toggleFormPerm(perm)}
                  className="accent-pink-600 w-4 h-4"
                />
                <span>{PERMISSION_LABELS[perm][language]}</span>
              </label>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-xs font-semibold text-rose-700">{error}</p>
        )}

        <button
          type="submit"
          className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold"
        >
          {t.createStaffBtn}
        </button>
      </form>

      {/* Existing Staff List */}
      <section className="rounded-2xl border border-purple-100 bg-white overflow-hidden">
        <div className="p-4 border-b border-purple-100/80">
          <h3 className="font-display text-base font-bold text-[#1E1128]">
            {language === 'bn' ? 'অ্যাডমিন ও মডারেটর তালিকা' : 'Admin Team Accounts'} ({staff.length})
          </h3>
        </div>
        {staff.length === 0 ? (
          <p className="p-6 text-center text-xs text-purple-900/60">
            {language === 'bn'
              ? 'এখনো কোনো সহকারী অ্যাডমিন বা মডারেটর যোগ করা হয়নি।'
              : 'No assistant admins or moderators created yet.'}
          </p>
        ) : (
          <div className="divide-y divide-purple-100/80">
            {staff.map((member) => (
              <div key={member.id} className="p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#1E1128]">
                      {member.displayName} (@{member.username}) ·{' '}
                      <span className="text-pink-700">{member.role}</span>
                    </p>
                    <p className="text-[11px] text-purple-900/65">
                      Created {member.createdAt} ·{' '}
                      {member.active ? 'Active' : 'Revoked / Disabled'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateStaff(member.id, member.permissions, !member.active)
                    }
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold shrink-0 ${
                      member.active
                        ? 'bg-rose-50 border border-rose-200 text-rose-800'
                        : 'bg-purple-700 text-white'
                    }`}
                  >
                    {member.active
                      ? language === 'bn'
                        ? 'অ্যাক্সেস স্থগিত করুন'
                        : 'Revoke Access'
                      : language === 'bn'
                        ? 'সক্রিয় করুন'
                        : 'Restore Access'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(Object.keys(PERMISSION_LABELS) as AdminPermission[]).map((perm) => {
                    const has = member.permissions.includes(perm);
                    return (
                      <button
                        key={perm}
                        type="button"
                        onClick={() => {
                          const next = has
                            ? member.permissions.filter((p) => p !== perm)
                            : [...member.permissions, perm];
                          onUpdateStaff(member.id, next, member.active);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                          has
                            ? 'bg-purple-900 text-white border-purple-900'
                            : 'bg-[#FAF6FD] text-purple-900/70 border-purple-100'
                        }`}
                      >
                        {PERMISSION_LABELS[perm][language]}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

interface AdminAppSectionProps {
  language: Language;
  isOwner: boolean;
  canManageAnnouncements: boolean;
  announcements: AppAnnouncement[];
  appConfig: AppPlatformConfig;
  onCreateAnnouncement: (
    ann: Omit<AppAnnouncement, 'id' | 'createdAt' | 'createdBy'>
  ) => Promise<void>;
  onToggleAnnouncement: (annId: string) => Promise<void>;
  onUpdateConfig: (next: AppPlatformConfig) => Promise<void>;
}

export const AdminAppSection: React.FC<AdminAppSectionProps> = ({
  language,
  isOwner,
  canManageAnnouncements,
  announcements,
  appConfig,
  onCreateAnnouncement,
  onToggleAnnouncement,
  onUpdateConfig,
}) => {
  const t = ADMIN_TRANSLATIONS[language];
  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodyBn, setBodyBn] = useState('');
  const [audience, setAudience] = useState<AppAnnouncement['audience']>('all');

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() || !bodyEn.trim()) return;
    await onCreateAnnouncement({
      titleEn: titleEn.trim(),
      titleBn: titleBn.trim() || titleEn.trim(),
      bodyEn: bodyEn.trim(),
      bodyBn: bodyBn.trim() || bodyEn.trim(),
      audience,
      active: true,
    });
    setTitleEn('');
    setTitleBn('');
    setBodyEn('');
    setBodyBn('');
  };

  return (
    <div className="space-y-6">
      {/* Platform Language & Config */}
      <section className="rounded-2xl border border-purple-100 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-purple-700" />
            <h2 className="font-display text-base font-bold text-[#1E1128]">
              {language === 'bn'
                ? 'অ্যাপ ভাষা ও প্ল্যাটফর্ম সেটিংস'
                : 'Language & Platform Settings'}
            </h2>
          </div>
          {!isOwner && <span className="text-xs text-purple-800/70">{t.ownerOnlyTag}</span>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="p-3.5 rounded-xl border border-purple-100 bg-[#FAF6FD] flex items-center justify-between">
            <span className="font-semibold">Bengali Language (বাংলা)</span>
            <input
              type="checkbox"
              disabled={!isOwner}
              checked={appConfig.bengaliEnabled}
              onChange={(e) =>
                onUpdateConfig({...appConfig, bengaliEnabled: e.target.checked})
              }
              className="accent-pink-600 w-4 h-4"
            />
          </label>
          <label className="p-3.5 rounded-xl border border-purple-100 bg-[#FAF6FD] flex items-center justify-between">
            <span className="font-semibold">English Language</span>
            <input
              type="checkbox"
              disabled={!isOwner}
              checked={appConfig.englishEnabled}
              onChange={(e) =>
                onUpdateConfig({...appConfig, englishEnabled: e.target.checked})
              }
              className="accent-pink-600 w-4 h-4"
            />
          </label>
          <label className="p-3.5 rounded-xl border border-purple-100 bg-[#FAF6FD] flex items-center justify-between">
            <span className="font-semibold">Allow New Registrations</span>
            <input
              type="checkbox"
              disabled={!isOwner}
              checked={appConfig.allowNewRegistrations}
              onChange={(e) =>
                onUpdateConfig({
                  ...appConfig,
                  allowNewRegistrations: e.target.checked,
                })
              }
              className="accent-pink-600 w-4 h-4"
            />
          </label>
          <label className="p-3.5 rounded-xl border border-purple-100 bg-[#FAF6FD] flex items-center justify-between">
            <span className="font-semibold">Maintenance Mode</span>
            <input
              type="checkbox"
              disabled={!isOwner}
              checked={appConfig.maintenanceMode}
              onChange={(e) =>
                onUpdateConfig({...appConfig, maintenanceMode: e.target.checked})
              }
              className="accent-rose-600 w-4 h-4"
            />
          </label>
        </div>
      </section>

      {/* Announcements Manager */}
      {canManageAnnouncements && (
        <form
          onSubmit={handlePublish}
          className="rounded-2xl border border-purple-100 bg-white p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-pink-600" />
            <h2 className="font-display text-base font-bold text-[#1E1128]">
              {t.publishAnnouncementBtn}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Title (English)"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              className="h-11 px-3 rounded-xl border border-purple-200 text-sm"
            />
            <input
              type="text"
              placeholder="Title (বাংলা)"
              value={titleBn}
              onChange={(e) => setTitleBn(e.target.value)}
              className="h-11 px-3 rounded-xl border border-purple-200 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <textarea
              rows={2}
              required
              placeholder="Message (English)"
              value={bodyEn}
              onChange={(e) => setBodyEn(e.target.value)}
              className="p-3 rounded-xl border border-purple-200 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Message (বাংলা)"
              value={bodyBn}
              onChange={(e) => setBodyBn(e.target.value)}
              className="p-3 rounded-xl border border-purple-200 text-sm"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <select
              value={audience}
              onChange={(e) =>
                setAudience(e.target.value as AppAnnouncement['audience'])
              }
              className="h-11 px-3 rounded-xl border border-purple-200 bg-white text-xs font-semibold"
            >
              <option value="all">All Users</option>
              <option value="vip">VIP & SVIP Members</option>
              <option value="hosts">Voice Room Hosts</option>
            </select>
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{t.publishAnnouncementBtn}</span>
            </button>
          </div>
        </form>
      )}

      <section className="rounded-2xl border border-purple-100 bg-white divide-y divide-purple-100/80 overflow-hidden">
        {announcements.map((ann) => (
          <div
            key={ann.id}
            className="p-4 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#1E1128] truncate">
                {language === 'bn' ? ann.titleBn : ann.titleEn}
              </p>
              <p className="text-xs text-purple-900/75 mt-0.5">
                {language === 'bn' ? ann.bodyBn : ann.bodyEn}
              </p>
              <p className="text-[11px] text-purple-900/55 mt-1">
                Audience: {ann.audience} · {ann.createdAt} · By {ann.createdBy}
              </p>
            </div>
            {canManageAnnouncements && (
              <button
                type="button"
                onClick={() => onToggleAnnouncement(ann.id)}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold shrink-0 ${
                  ann.active
                    ? 'bg-purple-100 text-purple-950'
                    : 'bg-pink-600 text-white'
                }`}
              >
                {ann.active ? 'Hide' : 'Show'}
              </button>
            )}
          </div>
        ))}
      </section>
    </div>
  );
};

export const AdminSecuritySection: React.FC<{
  language: Language;
  auditLogs: AuditLogEntry[];
}> = ({language, auditLogs}) => {
  const t = ADMIN_TRANSLATIONS[language];
  const [filter, setFilter] = useState<'all' | AuditLogEntry['severity']>('all');
  const visibleLogs = auditLogs.filter(
    (log) => filter === 'all' || log.severity === filter
  );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-purple-100 bg-white p-5 space-y-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-purple-700" />
          <h2 className="font-display text-base font-bold text-[#1E1128]">
            {language === 'bn'
              ? 'সার্ভার নিরাপত্তা ও সুরক্ষা ব্যবস্থা'
              : 'Verified Server Security Controls'}
          </h2>
        </div>
        <p className="text-xs text-purple-900/75 leading-relaxed">
          {language === 'bn'
            ? 'অ্যাডমিন পাসকোড ও পেমেন্ট গেটওয়ে সিক্রেট শুধুমাত্র সার্ভারে সংরক্ষিত। প্রতিটি অ্যাকশন সার্ভার Bearer টোকেন ও অডিট লগে যাচাই হয়।'
            : 'Admin passcodes, scrypt password hashes, and bKash/Nagad secrets remain strictly on the server. Session tokens stay in memory and every mutation verifies role permissions and records an audit log entry.'}
        </p>
      </section>

      <section className="rounded-2xl border border-purple-100 bg-white overflow-hidden">
        <div className="p-4 border-b border-purple-100/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold text-[#1E1128]">
            {t.auditLogTitle} ({visibleLogs.length})
          </h3>
          <div className="flex items-center gap-1.5">
            {(['all', 'info', 'warning', 'critical'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setFilter(sev)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold capitalize ${
                  filter === sev
                    ? 'bg-purple-900 text-white'
                    : 'bg-[#F8F4FA] text-purple-950/75'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-purple-100/80">
          {visibleLogs.map((log) => (
            <div key={log.id} className="p-4 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={`font-mono-num font-bold ${
                    log.severity === 'critical'
                      ? 'text-rose-700'
                      : log.severity === 'warning'
                        ? 'text-amber-700'
                        : 'text-purple-800'
                  }`}
                >
                  {log.action}
                </span>
                <span className="text-[11px] font-mono-num text-purple-900/55">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
              <p className="text-xs font-semibold text-[#1E1128]">
                Target: {log.target} · By {log.actorName} ({log.actorRole})
              </p>
              {log.reason && (
                <p className="text-xs text-purple-900/70">Reason: {log.reason}</p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
