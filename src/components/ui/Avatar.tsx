import React, {useEffect, useState} from 'react';
import {Crown} from 'lucide-react';
import {VipTier} from '../../types/app';

interface AvatarProps {
  src?: string;
  name: string;
  initials: string;
  tint?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  frameId?: string | null;
  vipTier?: VipTier;
  isSpeaking?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-8 h-8 text-xs',
  sm: 'w-10 h-10 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-20 h-20 text-xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  initials,
  tint = 'from-pink-500 to-purple-600',
  size = 'md',
  frameId = null,
  vipTier = 'none',
  isSpeaking = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const frameRingClass =
    frameId === 'frame-royal-plum'
      ? 'ring-2 ring-purple-600 ring-offset-2 ring-offset-white'
      : frameId === 'frame-rose-petal'
        ? 'ring-2 ring-pink-500 ring-offset-2 ring-offset-white'
        : isSpeaking
          ? 'ring-2 ring-fuchsia-500 ring-offset-2 ring-offset-white'
          : 'ring-1 ring-purple-100';

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center">
      <div
        className={`${SIZE_CLASSES[size]} rounded-full overflow-hidden flex items-center justify-center font-semibold text-white bg-gradient-to-br ${tint} ${frameRingClass} transition-transform duration-150`}
      >
        {src && !imgFailed ? (
          <img
            src={src}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span aria-hidden="true">{initials}</span>
        )}
      </div>

      {vipTier !== 'none' && (
        <span
          title={vipTier === 'svip' ? 'SVIP' : 'VIP'}
          className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-sm ${
            vipTier === 'svip'
              ? 'bg-purple-700 text-amber-300'
              : 'bg-pink-600 text-white'
          }`}
        >
          <Crown className="w-2.5 h-2.5" />
        </span>
      )}
    </div>
  );
};
