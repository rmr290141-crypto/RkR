import React, {useRef, useState} from 'react';
import {Camera, CheckCircle2, Trash2} from 'lucide-react';
import type {Language} from '../../types/app.ts';
import {TRANSLATIONS} from '../../i18n/translations.ts';

export const PROFILE_PHOTO_STORAGE_KEY = 'sobarJanProfilePhoto';

export function loadSavedProfilePhoto(): string | undefined {
  try {
    const val = localStorage.getItem(PROFILE_PHOTO_STORAGE_KEY);
    if (val && val.startsWith('data:image/')) {
      return val;
    }
  } catch {
    // Ignore storage read restrictions
  }
  return undefined;
}

interface ProfilePhotoPickerProps {
  language: Language;
  currentPhotoUrl?: string;
  onPhotoChange: (nextPhotoUrl: string | undefined) => void;
  compact?: boolean;
}

export const ProfilePhotoPicker: React.FC<ProfilePhotoPickerProps> = ({
  language,
  currentPhotoUrl,
  onPhotoChange,
  compact = false,
}) => {
  const t = TRANSLATIONS[language];
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<{text: string; error?: boolean} | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setStatus({
        error: true,
        text:
          language === 'bn'
            ? 'অনুগ্রহ করে একটি সঠিক ইমেজ ফাইল নির্বাচন করুন।'
            : 'Please choose a valid image file.',
      });
      return;
    }

    if (file.size > 1024 * 1024) {
      setStatus({
        error: true,
        text: t.photoSizeError,
      });
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result.startsWith('data:image/')) {
        setStatus({
          error: true,
          text:
            language === 'bn'
              ? 'ছবি পড়া সম্ভব হয়নি। অন্য ছবি চেষ্টা করুন।'
              : 'Could not read image file. Please try another photo.',
        });
        return;
      }
      try {
        localStorage.setItem(PROFILE_PHOTO_STORAGE_KEY, result);
      } catch {
        // Storage quota full fallback still updates active session photo
      }
      onPhotoChange(result);
      setStatus({text: t.photoSelectedMsg});
    };
    reader.readAsDataURL(file);
  };

  const handleClear = () => {
    try {
      localStorage.removeItem(PROFILE_PHOTO_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    if (inputRef.current) inputRef.current.value = '';
    onPhotoChange(undefined);
    setStatus({
      text:
        language === 'bn' ? 'ডিফল্ট ছবি ফিরিয়ে আনা হয়েছে' : 'Default profile photo restored',
    });
  };

  return (
    <div
      className={`rounded-2xl border border-purple-100 bg-[#FAF6FD] ${
        compact ? 'p-3.5' : 'p-4'
      } space-y-2.5`}
    >
      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-purple-950">
          <Camera className="w-4 h-4 text-pink-600 shrink-0" />
          <span>{t.choosePhotoLabel}</span>
        </label>
        {currentPhotoUrl && currentPhotoUrl.startsWith('data:image/') && (
          <button
            type="button"
            onClick={handleClear}
            className="text-[11px] font-semibold text-rose-700 hover:underline flex items-center gap-1 shrink-0"
          >
            <Trash2 className="w-3 h-3" />
            <span>{t.removePhotoBtn}</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="w-full p-2.5 border border-purple-200 rounded-xl bg-white text-xs text-purple-950 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100 cursor-pointer"
      />

      <p className="text-[11px] text-purple-900/65">
        {language === 'bn'
          ? 'JPG, PNG বা WebP · সর্বোচ্চ সাইজ ১ MB'
          : 'JPG, PNG, or WebP · Max size 1 MB'}
      </p>

      {status && (
        <div
          className={`rounded-xl px-3 py-2 text-xs font-semibold flex items-center gap-2 ${
            status.error
              ? 'bg-rose-50 border border-rose-200 text-rose-800'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
          }`}
        >
          {!status.error && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
          <span>{status.text}</span>
        </div>
      )}
    </div>
  );
};
