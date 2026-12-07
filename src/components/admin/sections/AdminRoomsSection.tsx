import React, {useState} from 'react';
import {
  Ban,
  CheckCircle2,
  DoorClosed,
  Radio,
  RotateCcw,
  UserMinus,
  Users,
} from 'lucide-react';
import type {Language} from '../../../types/app.ts';
import type {
  AdminVoiceRoomRecord,
  RoomReportRecord,
} from '../../../types/admin.ts';
import {AdminConfirmDialog} from '../AdminConfirmDialog.tsx';

interface AdminRoomsSectionProps {
  language: Language;
  canManageRooms: boolean;
  rooms: AdminVoiceRoomRecord[];
  roomReports: RoomReportRecord[];
  onKickSpeaker: (roomId: string, userId: string, reason: string) => Promise<void>;
  onModerateRoom: (
    roomId: string,
    action: 'close' | 'reopen' | 'suspend_host',
    reason: string
  ) => Promise<void>;
  onResolveRoomReport: (
    reportId: string,
    status: RoomReportRecord['status']
  ) => Promise<void>;
}

export const AdminRoomsSection: React.FC<AdminRoomsSectionProps> = ({
  language,
  canManageRooms,
  rooms,
  roomReports,
  onKickSpeaker,
  onModerateRoom,
  onResolveRoomReport,
}) => {
  const [confirmState, setConfirmState] = useState<{
    room: AdminVoiceRoomRecord;
    action: 'close' | 'reopen' | 'suspend_host';
  } | null>(null);

  return (
    <div className="space-y-6">
      {/* Voice Rooms Control */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-bold text-[#1E1128]">
          {language === 'bn' ? 'লাইভ ভয়েস রুম নিয়ন্ত্রণ' : 'Active & Moderated Voice Rooms'}
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {rooms.map((room) => (
            <div
              key={room.id}
              className="rounded-2xl border border-purple-100 bg-white p-4 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <Radio
                      className={`w-3.5 h-3.5 ${
                        room.status === 'live' ? 'text-pink-600' : 'text-purple-400'
                      }`}
                    />
                    <span className="font-semibold text-purple-900/75">
                      {room.category} · {room.languageTag}
                    </span>
                    <span
                      className={`font-bold ${
                        room.status === 'live' ? 'text-purple-700' : 'text-rose-700'
                      }`}
                    >
                      · {room.status === 'live' ? 'LIVE' : 'CLOSED'}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#1E1128] mt-1">
                    {language === 'bn' ? room.titleBn : room.titleEn}
                  </h3>
                  <p className="text-xs text-purple-900/70 mt-0.5 flex items-center gap-2">
                    <span>
                      Host: {room.hostName} ({room.hostId})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Users className="w-3 h-3" /> {room.listenerCount}
                    </span>
                  </p>
                </div>
              </div>

              {/* Speakers inside Room */}
              <div className="rounded-xl bg-[#FAF6FD] border border-purple-100 p-3 space-y-2">
                <p className="text-[11px] font-semibold text-purple-900/70">
                  {language === 'bn' ? 'রুমের স্পিকার তালিকা' : 'Seated Speakers'}
                </p>
                {room.speakers.length === 0 ? (
                  <p className="text-xs text-purple-900/55">No speakers seated.</p>
                ) : (
                  <div className="space-y-1.5">
                    {room.speakers.map((sp) => (
                      <div
                        key={`${room.id}-${sp.userId}`}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-medium text-[#1E1128] truncate">
                          Seat #{sp.seatNumber} · {sp.userName}{' '}
                          {sp.isHost ? '(Host)' : ''}
                        </span>
                        {canManageRooms && !sp.isHost && (
                          <button
                            type="button"
                            onClick={() =>
                              onKickSpeaker(
                                room.id,
                                sp.userId,
                                'Removed from speaker seat by moderator'
                              )
                            }
                            className="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-semibold flex items-center gap-1 hover:bg-rose-100 shrink-0"
                          >
                            <UserMinus className="w-3 h-3" />
                            <span>{language === 'bn' ? 'রিমুভ' : 'Remove'}</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {canManageRooms && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {room.status === 'live' ? (
                    <button
                      type="button"
                      onClick={() => setConfirmState({room, action: 'close'})}
                      className="min-h-[38px] px-3 rounded-xl border border-purple-200 text-xs font-semibold text-purple-950 flex items-center gap-1.5 hover:bg-purple-50"
                    >
                      <DoorClosed className="w-3.5 h-3.5" />
                      <span>{language === 'bn' ? 'রুম বন্ধ করুন' : 'Close Room'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmState({room, action: 'reopen'})}
                      className="min-h-[38px] px-3 rounded-xl bg-purple-700 text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{language === 'bn' ? 'পুনরায় চালু' : 'Reopen Room'}</span>
                    </button>
                  )}

                  {!room.hostSuspended && (
                    <button
                      type="button"
                      onClick={() => setConfirmState({room, action: 'suspend_host'})}
                      className="min-h-[38px] px-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-1.5 hover:bg-rose-100"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>
                        {language === 'bn' ? 'হোস্ট স্থগিত করুন' : 'Suspend Host'}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Room Reports */}
      <section className="rounded-2xl border border-purple-100 bg-white overflow-hidden">
        <div className="p-4 border-b border-purple-100/80">
          <h2 className="font-display text-base font-bold text-[#1E1128]">
            {language === 'bn' ? 'ভয়েস রুম রিপোর্টসমূহ' : 'Voice Room Reports'}
          </h2>
        </div>
        <div className="divide-y divide-purple-100/80">
          {roomReports.map((rep) => (
            <div
              key={rep.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <p className="text-xs sm:text-sm font-bold text-[#1E1128]">
                  {rep.roomTitle} · Host: {rep.hostName}
                </p>
                <p className="text-xs text-purple-900/75">{rep.reason}</p>
                <p className="text-[11px] text-purple-900/55">
                  Reporter: {rep.reporterName} · {rep.createdAt} · Status: {rep.status}
                </p>
              </div>

              {canManageRooms && rep.status === 'pending' && (
                <button
                  type="button"
                  onClick={() => onResolveRoomReport(rep.id, 'resolved')}
                  className="min-h-[38px] px-3.5 rounded-xl bg-purple-900 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{language === 'bn' ? 'সমাধান করুন' : 'Resolve Report'}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <AdminConfirmDialog
        open={confirmState !== null}
        language={language}
        title={
          confirmState?.action === 'suspend_host'
            ? 'Suspend Room Host & Close Room'
            : confirmState?.action === 'close'
              ? 'Close Voice Room'
              : 'Reopen Voice Room'
        }
        description={
          confirmState
            ? `${confirmState.room.titleEn} (Host: ${confirmState.room.hostName})`
            : ''
        }
        danger={confirmState?.action !== 'reopen'}
        onClose={() => setConfirmState(null)}
        onConfirm={async (reason) => {
          if (!confirmState) return;
          await onModerateRoom(confirmState.room.id, confirmState.action, reason);
          setConfirmState(null);
        }}
      />
    </div>
  );
};
