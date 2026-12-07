import React, {useState} from 'react';
import {AlertTriangle} from 'lucide-react';
import type {Language} from '../../types/app.ts';
import {ADMIN_TRANSLATIONS} from '../../i18n/adminTranslations.ts';
import {BottomSheet} from '../ui/BottomSheet.tsx';

interface AdminConfirmDialogProps {
  open: boolean;
  language: Language;
  title: string;
  description: string;
  confirmLabel?: string;
  requireReason?: boolean;
  danger?: boolean;
  extraField?: React.ReactNode;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export const AdminConfirmDialog: React.FC<AdminConfirmDialogProps> = ({
  open,
  language,
  title,
  description,
  confirmLabel,
  requireReason = true,
  danger = true,
  extraField,
  onClose,
  onConfirm,
}) => {
  const t = ADMIN_TRANSLATIONS[language];
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (requireReason && reason.trim().length < 4) {
      setError(
        language === 'bn'
          ? 'অন্তত ৪ অক্ষরের একটি স্পষ্ট কারণ লিখুন।'
          : 'Please provide a clear reason (at least 4 characters).'
      );
      return;
    }
    const clean = reason.trim();
    setReason('');
    setError(null);
    onConfirm(clean);
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div
          className={`rounded-2xl border p-3.5 flex items-start gap-3 ${
            danger
              ? 'border-rose-200 bg-rose-50 text-rose-950'
              : 'border-purple-200 bg-[#F8F3FC] text-purple-950'
          }`}
        >
          <AlertTriangle
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              danger ? 'text-rose-600' : 'text-purple-700'
            }`}
          />
          <p className="text-xs leading-relaxed">{description}</p>
        </div>

        {extraField}

        {requireReason && (
          <div>
            <label className="block text-xs font-semibold text-purple-950 mb-1.5">
              {t.reasonLabel}
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              placeholder={t.reasonPlaceholder}
              className="w-full rounded-xl border border-purple-200 bg-[#FAF7FC] p-3 text-sm text-[#1E1128] focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
          </div>
        )}

        {error && <p className="text-xs font-semibold text-rose-700">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              setReason('');
              setError(null);
              onClose();
            }}
            className="min-h-[44px] px-4 rounded-xl border border-purple-200 text-xs font-semibold text-purple-950 hover:bg-purple-50"
          >
            {t.cancelBtn}
          </button>
          <button
            type="submit"
            className={`min-h-[44px] px-5 rounded-xl text-xs font-semibold text-white ${
              danger
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-gradient-to-r from-pink-600 to-purple-700 hover:opacity-95'
            }`}
          >
            {confirmLabel || t.confirmBtn}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
};
