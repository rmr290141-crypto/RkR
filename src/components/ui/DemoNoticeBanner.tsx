import React from 'react';
import {ShieldAlert} from 'lucide-react';

interface DemoNoticeBannerProps {
  title: string;
  body: string;
  compact?: boolean;
}

export const DemoNoticeBanner: React.FC<DemoNoticeBannerProps> = ({
  title,
  body,
  compact = false,
}) => {
  return (
    <div
      role="status"
      className={`rounded-2xl border border-purple-200/80 bg-[#F8F3FC] text-[#2D183D] ${
        compact ? 'px-3.5 py-2.5' : 'p-4'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-white border border-purple-100 flex items-center justify-center shrink-0 text-purple-700">
          <ShieldAlert className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-purple-950">{title}</p>
          <p className="text-xs text-purple-900/75 leading-relaxed mt-0.5">
            {body}
          </p>
        </div>
      </div>
    </div>
  );
};
