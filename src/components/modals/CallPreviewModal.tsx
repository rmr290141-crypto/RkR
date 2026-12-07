import React, {useState} from 'react';
import {Mic, MicOff, PhoneOff, Video, VideoOff} from 'lucide-react';
import {Language, UserProfile} from '../../types/app';
import {TRANSLATIONS} from '../../i18n/translations';
import {Avatar} from '../ui/Avatar';

interface CallPreviewModalProps {
  open: boolean;
  mode: 'audio' | 'video';
  peer: UserProfile | null;
  language: Language;
  onClose: () => void;
}

export const CallPreviewModal: React.FC<CallPreviewModalProps> = ({
  open,
  mode,
  peer,
  language,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(mode === 'audio');

  if (!open || !peer) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1E1128] text-white flex flex-col justify-between p-6 sm:p-10"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'video' ? t.videoCallPreview : t.audioCallPreview}
    >
      <div className="text-center pt-4">
        <p className="text-xs font-medium text-pink-300">
          {mode === 'video' ? t.videoCallPreview : t.audioCallPreview} ·{' '}
          {language === 'bn' ? 'আর্কিটেকচার প্রিভিউ' : 'Architecture Preview'}
        </p>
        <h3 className="font-display text-2xl font-bold mt-2">{peer.name}</h3>
        <p className="text-sm text-purple-200/80 mt-0.5">
          {peer.country} · {peer.id}
        </p>
      </div>

      <div className="flex flex-col items-center justify-center my-auto gap-5">
        <div className="p-2 rounded-full bg-white/10">
          <Avatar
            src={peer.avatarUrl}
            name={peer.name}
            initials={peer.initials}
            tint={peer.avatarTint}
            size="xl"
            vipTier={peer.vipTier}
          />
        </div>
        <div className="max-w-md text-center rounded-2xl bg-white/10 border border-white/15 p-4 text-xs text-purple-100 leading-relaxed">
          {t.callArchitectureNote}
        </div>
      </div>

      <div className="flex items-center justify-center gap-5 pb-safe pb-4">
        <button
          type="button"
          onClick={() => setMuted((v) => !v)}
          className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
            muted ? 'bg-white text-[#1E1128]' : 'bg-white/15 text-white hover:bg-white/25'
          }`}
          aria-label={muted ? t.unmuteMic : t.muteMic}
        >
          {muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
        </button>

        {mode === 'video' && (
          <button
            type="button"
            onClick={() => setCamOff((v) => !v)}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
              camOff ? 'bg-white text-[#1E1128]' : 'bg-white/15 text-white hover:bg-white/25'
            }`}
            aria-label="Toggle Camera"
          >
            {camOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-16 h-14 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center transition-colors"
          aria-label="End Call Preview"
        >
          <PhoneOff className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};
