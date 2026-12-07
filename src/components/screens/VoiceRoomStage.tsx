import React, {useEffect, useState} from 'react';
import {
  CalendarDays,
  Crown,
  Gamepad2,
  Gift,
  Grid2X2,
  Lock,
  Mic,
  MicOff,
  Music2,
  Palette,
  Phone,
  Send,
  Settings,
  Smile,
  Users,
  Video,
  X,
} from 'lucide-react';
import {Language, UserProfile, VoiceRoom} from '../../types/app';
import {TRANSLATIONS} from '../../i18n/translations';
import {Avatar} from '../ui/Avatar';

interface VoiceRoomStageProps {
  room: VoiceRoom;
  currentUser: UserProfile;
  language: Language;
  onBack: () => void;
  onTakeSeat: (roomId: string, seatNumber: number) => void;
  onLeaveSeat: (roomId: string) => void;
  onToggleMute: (roomId: string) => void;
  onSendChat: (roomId: string, text: string) => void;
  onOpenGiftSheet: (recipients: UserProfile[]) => void;
  onPreviewCall: (mode: 'audio' | 'video', peer: UserProfile) => void;
  onOpenGames?: () => void;
}

const QUICK_EMOJIS = ['❤️', '👏', '🌹', '🔥', '🎵', '😂'];

export const VoiceRoomStage: React.FC<VoiceRoomStageProps> = ({
  room,
  currentUser,
  language,
  onBack,
  onTakeSeat,
  onLeaveSeat,
  onToggleMute,
  onSendChat,
  onOpenGiftSheet,
  onPreviewCall,
  onOpenGames,
}) => {
  const t = TRANSLATIONS[language];
  const [chatText, setChatText] = useState('');
  const [roomTheme, setRoomTheme] = useState<'desert' | 'royal'>('desert');
  const [musicOn, setMusicOn] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showEmojiTray, setShowEmojiTray] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [giftSeconds, setGiftSeconds] = useState(193);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setGiftSeconds((prev) => (prev <= 1 ? 193 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const mySeat = room.seats.find((s) => s.user?.id === currentUser.id);
  const activeSpeakers = room.seats
    .map((s) => s.user)
    .filter((u): u is UserProfile => u !== null && u.id !== currentUser.id);
  const hostUser = room.seats[0]?.user || activeSpeakers[0];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(room.id, chatText.trim());
    setChatText('');
    setShowEmojiTray(false);
  };

  const handleSendEmoji = (emoji: string) => {
    onSendChat(room.id, emoji);
    setShowEmojiTray(false);
  };

  return (
    <div
      className={`relative flex min-h-[660px] w-full flex-col overflow-hidden rounded-3xl text-white shadow-xl border border-purple-200/30 ${
        roomTheme === 'desert' ? 'bg-[#b66a31]' : 'bg-[#2B123F]'
      }`}
    >
      {/* Stage Backdrop */}
      {roomTheme === 'desert' ? (
        <>
          <div className="absolute inset-0 bg-gradient-to-b from-[#526b55] via-[#d89a48] to-[#9d481f]" />
          <div
            className="absolute inset-0 opacity-50 pointer-events-none"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 35%, #f8d48a 0%, transparent 35%), linear-gradient(160deg, transparent 55%, #d87932 56%, #b95822 75%, #e49b45 76%)',
            }}
          />
          <div
            className="absolute bottom-[20%] left-0 right-0 text-center text-[110px] sm:text-[130px] opacity-75 drop-shadow-xl pointer-events-none select-none"
            aria-hidden="true"
          >
            🐪
          </div>
        </>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#2B123F] via-[#541872] to-[#981B68]" />
      )}

      {/* Room Header */}
      <header className="relative z-10 flex items-center justify-between gap-2 px-4 py-3.5 bg-black/20 backdrop-blur-sm">
        <div className="min-w-0">
          <div className="text-base sm:text-lg font-black truncate">
            ❀ {language === 'bn' ? room.titleBn : room.titleEn}
          </div>
          <div className="text-xs text-white/85 flex items-center gap-1.5">
            <span>
              {language === 'bn'
                ? `সদস্য: ${room.listenerCount} · Public Room`
                : `Members: ${room.listenerCount} · Public Room`}
            </span>
            <span aria-hidden="true">·</span>
            <span>{room.languageTag}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline text-xs font-semibold text-amber-100">
            🏆 {language === 'bn' ? 'প্রতি ঘণ্টায় র‍্যাঙ্ক' : 'Hourly Rank'}
          </span>
          <button
            type="button"
            onClick={() => setShowMenu((v) => !v)}
            className="min-h-[38px] min-w-[38px] rounded-xl bg-black/20 hover:bg-black/35 flex items-center justify-center"
            aria-label="Room Settings"
          >
            <Settings size={20} />
          </button>
          <button
            type="button"
            onClick={onBack}
            className="min-h-[38px] min-w-[38px] rounded-xl bg-black/20 hover:bg-black/35 flex items-center justify-center"
            aria-label="Leave Room View"
          >
            <X size={21} />
          </button>
        </div>
      </header>

      {/* Rank & Live Gift Timer Strip */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setShowMembers((v) => !v)}
          className="rounded-full bg-black/25 hover:bg-black/35 px-3.5 py-1.5 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors"
        >
          <span>🏆 Room Rank #1</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenGiftSheet(activeSpeakers)}
          className="rounded-full bg-black/30 hover:bg-black/45 px-3.5 py-1.5 text-xs sm:text-sm font-semibold font-mono-num transition-colors"
        >
          🎁 Gift Event · {giftSeconds}s
        </button>
      </div>

      {/* 10-Seat Speaker Stage (5x2 Responsive Grid) */}
      <div className="relative z-10 grid grid-cols-5 gap-y-5 gap-x-1.5 sm:gap-x-3 px-2.5 sm:px-5 pt-3">
        {room.seats.map((seat) => {
          const isMine = seat.user?.id === currentUser.id;
          const occupied = Boolean(seat.user);
          return (
            <div key={seat.seatNumber} className="flex flex-col items-center">
              <button
                type="button"
                disabled={seat.isLocked || (occupied && !isMine)}
                onClick={() => {
                  if (!occupied && !seat.isLocked) {
                    onTakeSeat(room.id, seat.seatNumber);
                  } else if (isMine) {
                    onToggleMute(room.id);
                  }
                }}
                aria-label={
                  seat.isLocked
                    ? `Seat ${seat.seatNumber} locked`
                    : occupied
                      ? `${seat.user?.name}`
                      : `${t.takeSeat} ${seat.seatNumber}`
                }
                className={`relative flex h-[60px] w-[60px] sm:h-[74px] sm:w-[74px] items-center justify-center rounded-full border-2 transition-transform active:scale-95 ${
                  occupied
                    ? 'border-amber-300 bg-gradient-to-br from-pink-500 to-purple-700 shadow-[0_0_15px_#ffb7dc]'
                    : seat.isLocked
                      ? 'border-dashed border-white/40 bg-black/15 cursor-not-allowed'
                      : 'border-white/25 bg-black/25 hover:bg-black/35'
                }`}
              >
                {seat.isLocked ? (
                  <Lock size={22} className="text-white/75" />
                ) : seat.user ? (
                  <Avatar
                    src={seat.user.avatarUrl}
                    name={seat.user.name}
                    initials={seat.user.initials}
                    tint={seat.user.avatarTint}
                    size="md"
                    frameId={seat.user.equippedFrameId}
                    vipTier={seat.user.vipTier}
                    isSpeaking={!seat.isMuted && seat.isSpeaking}
                  />
                ) : (
                  <Mic size={22} className="text-white/90" />
                )}

                {(seat.isHost || isMine) && occupied && (
                  <span
                    className="absolute -top-2 -right-1 rounded-full bg-yellow-400 px-1.5 py-0.5 text-[10px] font-bold text-black shadow"
                    title={seat.isHost ? 'Host' : 'You'}
                  >
                    {seat.isHost ? <Crown className="w-3 h-3" /> : '👑'}
                  </span>
                )}

                {seat.user && seat.isMuted && (
                  <span className="absolute -bottom-1 -left-1 w-5 h-5 rounded-full bg-[#1E1128] text-pink-300 flex items-center justify-center border border-white/50">
                    <MicOff className="w-2.5 h-2.5" />
                  </span>
                )}
              </button>

              <span className="mt-1.5 text-[11px] sm:text-xs font-semibold text-center truncate max-w-[66px] sm:max-w-[82px] drop-shadow">
                {seat.user
                  ? isMine
                    ? language === 'bn'
                      ? 'আপনি'
                      : 'You'
                    : seat.user.name.split(' ')[0]
                  : seat.isLocked
                    ? language === 'bn'
                      ? 'লক'
                      : 'Locked'
                    : `${language === 'bn' ? 'সিট' : 'Seat'} ${seat.seatNumber}`}
              </span>
            </div>
          );
        })}
      </div>

      {/* Center Spacer + Ambience Pill + Live Chat Overlay */}
      <div className="relative z-10 flex flex-1 flex-col justify-end px-3 sm:px-4 pt-6 pb-3 gap-2.5">
        <div className="flex justify-center">
          <div className="rounded-2xl bg-black/25 backdrop-blur-xs px-4 py-1.5 text-xs text-white/95">
            {musicOn
              ? language === 'bn'
                ? '🎶 রুম মিউজিক জ্যাম চালু আছে — সবাই উপভোগ করছে!'
                : '🎶 Room Music Jam is playing — enjoy together!'
              : language === 'bn'
                ? '🎵 সবাই মিলে গান ও আড্ডা উপভোগ করুন'
                : '🎵 Enjoy live music and warm voice conversations'}
          </div>
        </div>

        {/* Live Chat Messages Feed */}
        <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
          {room.messages.length === 0 ? (
            <div className="inline-block rounded-xl bg-black/35 px-3 py-2 text-xs text-white/90">
              {language === 'bn'
                ? 'স্বাগতম! সবাই মিলে আড্ডা দিই ❤️'
                : 'Welcome! Say hello and join the stage ❤️'}
            </div>
          ) : (
            room.messages.slice(-5).map((msg) => (
              <div
                key={msg.id}
                className={`max-w-[88%] sm:max-w-[72%] rounded-xl px-3 py-2 text-xs backdrop-blur-xs ${
                  msg.kind === 'gift'
                    ? 'bg-pink-600/80 text-white border border-pink-300/40'
                    : 'bg-black/40 text-white'
                }`}
              >
                <span className="font-bold text-amber-200 mr-1.5">{msg.senderName}:</span>
                <span>{msg.text}</span>
                <span className="ml-2 text-[10px] text-white/60 font-mono-num">
                  {msg.timestamp}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Quick Emoji Picker Bar */}
      {showEmojiTray && (
        <div className="relative z-20 mx-3 mb-2 rounded-2xl bg-black/55 backdrop-blur-md p-2.5 flex items-center justify-around border border-white/15">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => handleSendEmoji(emoji)}
              className="w-10 h-10 rounded-xl hover:bg-white/15 text-xl flex items-center justify-center transition-transform active:scale-90"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Room Schedule / Event Card */}
      {showSchedule && (
        <div className="relative z-20 mx-3 mb-2 rounded-2xl bg-[#2B123F]/95 border border-pink-300/30 p-3.5 text-xs space-y-1 shadow-xl">
          <div className="flex items-center justify-between font-bold text-pink-200">
            <span>
              📅 {language === 'bn' ? 'রুম ইভেন্ট ও সূচি' : 'Room Events & Schedule'}
            </span>
            <button type="button" onClick={() => setShowSchedule(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-white/90">
            {language === 'bn'
              ? 'প্রতি ঘণ্টায় গিফট লিডারবোর্ড ও লাইভ অ্যাকুস্টিক সেশন।'
              : 'Hourly Gift Leaderboard & Evening Acoustic Host Session.'}
          </p>
        </div>
      )}

      {/* Active Stage Speakers Popover */}
      {showMembers && (
        <div className="relative z-20 mx-3 mb-2 rounded-2xl bg-[#2B123F]/95 border border-pink-300/30 p-3.5 text-xs space-y-2 shadow-xl">
          <div className="flex items-center justify-between font-bold text-pink-200">
            <span>
              👥 {language === 'bn' ? 'মাইকে যুক্ত সদস্যবৃন্দ' : 'On-Stage Speakers'} (
              {room.seats.filter((s) => s.user).length}/{room.seats.length})
            </span>
            <button type="button" onClick={() => setShowMembers(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {room.seats
              .filter((s) => s.user)
              .map((s) => (
                <span
                  key={s.seatNumber}
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold"
                >
                  #{s.seatNumber} {s.user?.name}
                </span>
              ))}
          </div>
        </div>
      )}

      {/* Toolbox Popup Menu */}
      {showMenu && (
        <div className="absolute bottom-32 right-3 z-30 grid grid-cols-2 gap-2 rounded-2xl bg-[#392047]/95 border border-pink-300/25 p-3 shadow-2xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => {
              setMusicOn((v) => !v);
              setShowMenu(false);
            }}
            className="px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-semibold flex items-center gap-1.5"
          >
            <Music2 className="w-3.5 h-3.5 text-pink-300" />
            <span>{musicOn ? 'Stop Music' : 'Music Jam'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowMenu(false);
              if (hostUser) onPreviewCall('video', hostUser);
            }}
            className="px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-semibold flex items-center gap-1.5"
          >
            <Video className="w-3.5 h-3.5 text-pink-300" />
            <span>{t.videoCallPreview}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowMembers((v) => !v);
              setShowMenu(false);
            }}
            className="px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-semibold flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5 text-pink-300" />
            <span>{language === 'bn' ? 'সদস্য' : 'Members'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRoomTheme((prev) => (prev === 'desert' ? 'royal' : 'desert'));
              setShowMenu(false);
            }}
            className="px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-semibold flex items-center gap-1.5"
          >
            <Palette className="w-3.5 h-3.5 text-pink-300" />
            <span>{language === 'bn' ? 'থিম বদলান' : 'Theme'}</span>
          </button>
          {onOpenGames && (
            <button
              type="button"
              onClick={() => {
                setShowMenu(false);
                onOpenGames();
              }}
              className="col-span-2 px-3 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>{t.gamesTitle}</span>
            </button>
          )}
        </div>
      )}

      {/* Room Controls Console */}
      <div className="relative z-10 bg-black/40 px-3 py-3.5 backdrop-blur-md border-t border-white/10 space-y-3">
        <div className="flex items-center justify-between gap-2">
          {mySeat ? (
            <>
              <button
                type="button"
                onClick={() => onToggleMute(room.id)}
                className={`flex flex-1 min-h-[42px] items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs sm:text-sm font-bold transition-colors ${
                  mySeat.isMuted ? 'bg-white/20 text-white' : 'bg-pink-600 text-white'
                }`}
              >
                {mySeat.isMuted ? <MicOff size={18} /> : <Mic size={18} />}
                <span>{mySeat.isMuted ? t.unmuteMic : t.muteMic}</span>
              </button>
              <button
                type="button"
                onClick={() => onLeaveSeat(room.id)}
                className="min-h-[42px] rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-bold whitespace-nowrap"
              >
                {t.leaveSeat}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                const openSeat = room.seats.find((s) => !s.user && !s.isLocked);
                if (openSeat) onTakeSeat(room.id, openSeat.seatNumber);
              }}
              className="flex flex-1 min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-pink-600 hover:bg-pink-700 px-3 py-2 text-xs sm:text-sm font-bold"
            >
              <Mic size={18} />
              <span>{t.takeSeat}</span>
            </button>
          )}

          {hostUser && (
            <button
              type="button"
              onClick={() => onPreviewCall('video', hostUser)}
              className="min-h-[42px] min-w-[42px] rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
              aria-label={t.videoCallPreview}
              title={t.videoCallPreview}
            >
              <Video size={19} />
            </button>
          )}

          <button
            type="button"
            onClick={() => setMusicOn((v) => !v)}
            className={`min-h-[42px] min-w-[42px] rounded-full flex items-center justify-center transition-colors ${
              musicOn ? 'bg-amber-400 text-[#1E1128]' : 'bg-white/15 hover:bg-white/25 text-white'
            }`}
            aria-label="Room Music"
            title="Room Music"
          >
            <Music2 size={19} />
          </button>

          <button
            type="button"
            onClick={() => onOpenGiftSheet(activeSpeakers)}
            className="min-h-[42px] flex items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 px-3.5 py-2 text-xs sm:text-sm font-bold shadow-md hover:opacity-95 whitespace-nowrap"
          >
            <Gift size={18} />
            <span>{language === 'bn' ? 'গিফট' : 'Gift'}</span>
          </button>
        </div>

        {/* Chat Input + Action Icons */}
        <form onSubmit={handleSend} className="flex items-center gap-2">
          {hostUser && (
            <button
              type="button"
              onClick={() => onPreviewCall('audio', hostUser)}
              className="min-h-[42px] min-w-[42px] rounded-full bg-black/25 hover:bg-black/40 flex items-center justify-center shrink-0"
              aria-label={t.audioCallPreview}
              title={t.audioCallPreview}
            >
              <Phone size={19} />
            </button>
          )}

          <div className="flex flex-1 items-center rounded-full bg-black/30 px-3.5 py-2 border border-white/10">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder={language === 'bn' ? 'হাই বলো...' : t.roomChatPlaceholder}
              className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/60"
            />
            <button
              type="submit"
              className="ml-2 text-pink-200 hover:text-white flex items-center justify-center"
              aria-label={t.sendBtn}
            >
              <Send size={18} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowEmojiTray((v) => !v)}
            className={`min-h-[42px] min-w-[42px] rounded-full flex items-center justify-center shrink-0 ${
              showEmojiTray ? 'bg-pink-600' : 'bg-black/25 hover:bg-black/40'
            }`}
            aria-label="Quick Emoji"
          >
            <Smile size={20} />
          </button>

          <button
            type="button"
            onClick={() => setShowSchedule((v) => !v)}
            className={`min-h-[42px] min-w-[42px] rounded-full flex items-center justify-center shrink-0 ${
              showSchedule ? 'bg-pink-600' : 'bg-black/25 hover:bg-black/40'
            }`}
            aria-label="Room Schedule"
          >
            <CalendarDays size={20} />
          </button>

          <button
            type="button"
            onClick={() => setShowMenu((v) => !v)}
            className={`min-h-[42px] min-w-[42px] rounded-full flex items-center justify-center shrink-0 ${
              showMenu ? 'bg-pink-600' : 'bg-black/25 hover:bg-black/40'
            }`}
            aria-label="Room Toolbox"
          >
            <Grid2X2 size={20} />
          </button>
        </form>
      </div>
    </div>
  );
};
