import React from 'react';
import {VirtualGift} from '../../types/app';

interface GiftArtProps {
  type: VirtualGift['artType'];
  className?: string;
}

export const GiftArt: React.FC<GiftArtProps> = ({type, className = 'w-10 h-10'}) => {
  switch (type) {
    case 'rose':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#FDF2F8" />
          <path d="M24 27V39" stroke="#7C3AED" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M24 33C20 33 17 30 17 27C20.5 27 23 29.5 24 33Z" fill="#A855F7" />
          <path
            d="M17 19C17 14 20.5 11 24 11C27.5 11 31 14 31 19C31 24 27.8 27 24 27C20.2 27 17 24 17 19Z"
            fill="#E11D74"
          />
          <path
            d="M20 17C20 14.8 21.8 13 24 13C26.2 13 28 14.8 28 17C28 19.5 26.2 21 24 21C21.8 21 20 19.5 20 17Z"
            fill="#FB7185"
          />
        </svg>
      );
    case 'lotus':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#F5F3FF" />
          <path d="M24 11C28 17 28 25 24 31C20 25 20 17 24 11Z" fill="#9333EA" />
          <path d="M13 21C18 20 22 24 23 31C17 30 14 26 13 21Z" fill="#EC4899" />
          <path d="M35 21C30 20 26 24 25 31C31 30 34 26 35 21Z" fill="#EC4899" />
          <path d="M15 33H33" stroke="#7C3AED" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'mic':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#FDF2F8" />
          <rect x="19" y="10" width="10" height="16" rx="5" fill="#7C3AED" />
          <path
            d="M15 22C15 27 19 31 24 31C29 31 33 27 33 22"
            stroke="#E11D74"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path d="M24 31V37M19 37H29" stroke="#E11D74" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#FAF5FF" />
          <path d="M24 8V12" stroke="#6D28D9" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="15" y="13" width="18" height="20" rx="7" fill="#EC4899" />
          <rect x="19" y="15" width="10" height="16" rx="4" fill="#FDE68A" fillOpacity="0.7" />
          <path d="M20 35H28" stroke="#6D28D9" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M24 35V39" stroke="#EC4899" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#FDF2F8" />
          <path
            d="M24 36L13.2 25.4C10.5 22.7 10.5 18.2 13.3 15.6C16 13.1 20.3 13.4 22.8 16.1L24 17.4L25.2 16.1C27.7 13.4 32 13.1 34.7 15.6C37.5 18.2 37.5 22.7 34.8 25.4L24 36Z"
            fill="#E11D74"
          />
          <path d="M18 19L24 25L30 19L24 16L18 19Z" fill="#FBCFE8" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#F5F3FF" />
          <path
            d="M26 11L29.5 18.5L37.5 19.6L31.7 25.2L33.1 33.2L26 29.4L18.9 33.2L20.3 25.2L14.5 19.6L22.5 18.5L26 11Z"
            fill="#7C3AED"
          />
          <path d="M10 34L17 28" stroke="#EC4899" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M12 38L18 33" stroke="#EC4899" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#FAF5FF" />
          <path
            d="M29 12C22.4 12.7 17.5 18.5 18.2 25.2C18.9 31.4 24.1 36 30.3 36C32.4 36 34.4 35.4 36.1 34.4C33.4 35.8 30.2 36.4 26.8 35.8C19.8 34.6 15 28 16.2 21C17.2 15.2 22.1 11 27.8 11C28.2 11 28.6 11.4 29 12Z"
            fill="#7C3AED"
          />
          <circle cx="31" cy="18" r="2.2" fill="#EC4899" />
          <circle cx="35" cy="23" r="1.4" fill="#EC4899" />
        </svg>
      );
    case 'crown':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#FDF2F8" />
          <path
            d="M11 32L14 17L21 23L24 14L27 23L34 17L37 32H11Z"
            fill="#7C3AED"
          />
          <rect x="12" y="33" width="24" height="3.5" rx="1.75" fill="#E11D74" />
          <circle cx="24" cy="13" r="2" fill="#EC4899" />
        </svg>
      );
  }
};
