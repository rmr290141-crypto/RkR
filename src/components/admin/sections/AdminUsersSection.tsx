import React, {useState} from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import type {Language} from '../../../types/app.ts';
import type {
  AdminUserRecord,
  UserComplaintReport,
} from '../../../types/admin.ts';
import {ADMIN_TRANSLATIONS} from '../../../i18n/adminTranslations.ts';
import {Avatar} from '../../ui/Avatar.tsx';
import {BottomSheet} from '../../ui/BottomSheet.tsx';
import {AdminConfirmDialog} from '../AdminConfirmDialog.tsx';

interface AdminUsersSectionProps {
  language: Language;
  users: AdminUserRecord[];
  complaints: UserComplaintReport[];
  canManageUsers: boolean;
  onModerateUser: (
    userId: string,
    action: 'suspend' | 'ban' | 'restore',
    reason: string,
    suspendHours?: number
  ) => Promise<void>;
  onResolveComplaint: (
    complaintId: string,
    decision: 'action_taken' | 'dismissed',
    note: string
  ) => Promise<void>;
}

export const AdminUsersSection: React.FC<AdminUsersSectionProps> = ({
  language,
  users,
  complaints,
  canManageUsers,
  onModerateUser,
  onResolveComplaint,
}) => {
  const t = ADMIN_TRANSLATIONS[language];
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended' | 'banned'>('all');
  const [inspectedUser, setInspectedUser] = useState<AdminUserRecord | null>(null);
  const [suspendHours, setSuspendHours] = useState(24);
  const [pendingAction, setPendingAction] = useState<{
    user: AdminUserRecord;
    action: 'suspend' | 'ban' | 'restore';
  } | null>(null);

  const filteredUsers = users.filter((u) => {
    const matchesStatus =
      statusFilter === 'all' || u.accountStatus === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.id.toLowerCase().includes(q) ||
      u.handle.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="space-y-6">
      {/* Search & Status Filters */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-purple-500 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchUsers}
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-purple-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(['all', 'active', 'suspended', 'banned'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold capitalize whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-purple-900 text-white'
                  : 'bg-white border border-purple-100 text-purple-950/75'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Users Directory */}
      <section className="rounded-2xl border border-purple-100 bg-white overflow-hidden">
        <div className="px-4 py-3.5 border-b border-purple-100/80 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#1E1128]">
            {language === 'bn' ? 'নিবন্ধিত ব্যবহারকারী তালিকা' : 'Registered Users'} ({filteredUsers.length})
          </h2>
          {!canManageUsers && (
            <span className="text-xs text-purple-800/70">Read-only view</span>
          )}
        </div>

        <div className="divide-y divide-purple-100/80">
          {filteredUsers.map((user) => (
            <div
              key={user.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  src={user.avatarUrl}
                  name={user.name}
                  initials={user.initials}
                  tint={user.avatarTint}
                  size="sm"
                  frameId={user.equippedFrameId}
                  vipTier={user.vipTier}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-[#1E1128] truncate">
                      {user.name}
                    </span>
                    <span className="font-mono-num text-[11px] text-purple-800/75">
                      · {user.id}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        user.accountStatus === 'active'
                          ? 'text-purple-700'
                          : user.accountStatus === 'suspended'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                      }`}
                    >
                      · {user.accountStatus.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs text-purple-900/65 truncate">
                    {user.country} · Lv.{user.level} · {user.coins.toLocaleString()} coins ·{' '}
                    {user.diamonds.toLocaleString()} diamonds
                  </p>
                  {user.statusReason && (
                    <p className="text-[11px] text-rose-700 mt-0.5 truncate">
                      {user.statusReason}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setInspectedUser(user)}
                  className="min-h-[38px] px-3 rounded-xl border border-purple-200 text-xs font-semibold text-purple-950 flex items-center gap-1 hover:bg-purple-50"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'প্রোফাইল' : 'View'}</span>
                </button>

                {canManageUsers && user.accountStatus === 'active' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPendingAction({user, action: 'suspend'})}
                      className="min-h-[38px] px-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 flex items-center gap-1 hover:bg-amber-100"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{t.suspendBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingAction({user, action: 'ban'})}
                      className="min-h-[38px] px-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center gap-1 hover:bg-rose-100"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>{t.banBtn}</span>
                    </button>
                  </>
                )}

                {canManageUsers && user.accountStatus !== 'active' && (
                  <button
                    type="button"
                    onClick={() => setPendingAction({user, action: 'restore'})}
                    className="min-h-[38px] px-3 rounded-xl bg-purple-700 text-white text-xs font-semibold flex items-center gap-1 hover:bg-purple-800"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.restoreBtn}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Complaints & Reports Queue */}
      <section className="rounded-2xl border border-purple-100 bg-white overflow-hidden">
        <div className="px-4 py-3.5 border-b border-purple-100/80 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-pink-600" />
          <h2 className="font-display text-base font-bold text-[#1E1128]">
            {language === 'bn' ? 'অভিযোগ ও রিপোর্ট পর্যালোচনা' : 'Complaints & User Reports'}
          </h2>
        </div>
        <div className="divide-y divide-purple-100/80">
          {complaints.map((rep) => (
            <div
              key={rep.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-bold text-[#1E1128]">
                  {rep.targetUserName} ({rep.targetUserId}) ·{' '}
                  <span className="text-pink-700">{rep.category}</span> ·{' '}
                  <span className="text-purple-800/70">{rep.status}</span>
                </p>
                <p className="text-xs text-purple-900/75">{rep.summary}</p>
                <p className="text-[11px] text-purple-900/55">
                  Reporter: {rep.reporterName} · {rep.createdAt}
                </p>
              </div>
              {canManageUsers && rep.status === 'pending' && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onResolveComplaint(rep.id, 'action_taken', 'Warning issued by moderator')
                    }
                    className="min-h-[38px] px-3 rounded-xl bg-pink-600 text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{language === 'bn' ? 'ব্যবস্থা নিন' : 'Mark Actioned'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onResolveComplaint(rep.id, 'dismissed', 'Reviewed — no violation')
                    }
                    className="min-h-[38px] px-3 rounded-xl border border-purple-200 text-xs font-semibold text-purple-950"
                  >
                    {language === 'bn' ? 'বাতিল' : 'Dismiss'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Profile Inspector Modal */}
      <BottomSheet
        open={inspectedUser !== null}
        onClose={() => setInspectedUser(null)}
        title={inspectedUser ? `${inspectedUser.name} (${inspectedUser.id})` : ''}
      >
        {inspectedUser && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3">
              <Avatar
                src={inspectedUser.avatarUrl}
                name={inspectedUser.name}
                initials={inspectedUser.initials}
                tint={inspectedUser.avatarTint}
                size="lg"
                vipTier={inspectedUser.vipTier}
              />
              <div>
                <p className="text-sm font-bold text-[#1E1128]">{inspectedUser.name}</p>
                <p className="text-purple-900/70">
                  {inspectedUser.email} · {inspectedUser.phone}
                </p>
                <p className="text-purple-900/70">
                  {inspectedUser.country} · Joined {inspectedUser.joinedAt}
                </p>
              </div>
            </div>
            <p className="text-sm text-[#2A1838]">{inspectedUser.bio}</p>
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#FAF6FD] border border-purple-100 p-3 text-center">
              <div>
                <p className="font-mono-num font-bold text-[#1E1128]">
                  {inspectedUser.coins.toLocaleString()}
                </p>
                <p className="text-[11px] text-purple-900/65">Coins (Demo)</p>
              </div>
              <div>
                <p className="font-mono-num font-bold text-purple-700">
                  {inspectedUser.diamonds.toLocaleString()}
                </p>
                <p className="text-[11px] text-purple-900/65">Diamonds (Demo)</p>
              </div>
              <div>
                <p className="font-mono-num font-bold text-pink-700">
                  Lv.{inspectedUser.level}
                </p>
                <p className="text-[11px] text-purple-900/65">
                  {inspectedUser.vipTier.toUpperCase()}
                </p>
              </div>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Moderation Confirmation Dialog */}
      <AdminConfirmDialog
        open={pendingAction !== null}
        language={language}
        title={
          pendingAction?.action === 'ban'
            ? language === 'bn'
              ? 'স্থায়ী ব্যান নিশ্চিত করুন'
              : 'Confirm Permanent Account Ban'
            : pendingAction?.action === 'suspend'
              ? language === 'bn'
                ? 'সাময়িক স্থগিত নিশ্চিত করুন'
                : 'Confirm Temporary Suspension'
              : language === 'bn'
                ? 'অ্যাকাউন্ট পুনরুদ্ধার করুন'
                : 'Restore User Account'
        }
        description={
          pendingAction
            ? `${pendingAction.user.name} (${pendingAction.user.id}) — ${
                pendingAction.action === 'ban'
                  ? 'This permanently locks account access and records a critical entry in the audit log.'
                  : pendingAction.action === 'suspend'
                    ? 'Temporarily restricts room hosting and login for the chosen duration.'
                    : 'Restores full active status to this account.'
              }`
            : ''
        }
        danger={pendingAction?.action !== 'restore'}
        extraField={
          pendingAction?.action === 'suspend' ? (
            <div>
              <label className="block text-xs font-semibold text-purple-950 mb-1.5">
                {language === 'bn' ? 'স্থগিতের সময়কাল (ঘণ্টা)' : 'Suspension duration (hours)'}
              </label>
              <select
                value={suspendHours}
                onChange={(e) => setSuspendHours(Number(e.target.value))}
                className="w-full h-11 px-3 rounded-xl border border-purple-200 bg-white text-sm"
              >
                <option value={12}>12 hours</option>
                <option value={24}>24 hours</option>
                <option value={72}>3 days (72 hours)</option>
                <option value={168}>7 days (168 hours)</option>
              </select>
            </div>
          ) : null
        }
        onClose={() => setPendingAction(null)}
        onConfirm={async (reason) => {
          if (!pendingAction) return;
          await onModerateUser(
            pendingAction.user.id,
            pendingAction.action,
            reason,
            pendingAction.action === 'suspend' ? suspendHours : undefined
          );
          setPendingAction(null);
        }}
      />
    </div>
  );
};
