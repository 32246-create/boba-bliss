import React from 'react';
import { useStore } from '../context/StoreContext';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export const BrandLogo: React.FC<LogoProps> = ({ size = 'md', showText = true }) => {
  const { settings } = useStore();
  const dims = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';

  return (
    <div className="flex items-center gap-3 select-none">
      {settings.logo_url ? (
        <img
          src={settings.logo_url}
          alt={settings.store_name}
          className={`${dims} rounded-xl object-cover border border-gold-500/40 shadow-gold`}
        />
      ) : (
        <div className={`${dims} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-[#1B1914] to-[#0A0A0A] border border-gold-500/40 shadow-gold`}>
          <svg viewBox="0 0 64 64" className="w-4/5 h-4/5" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="goldGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F7E7CE" />
                <stop offset="50%" stopColor="#D4AF37" />
                <stop offset="100%" stopColor="#9E7B1C" />
              </linearGradient>
            </defs>
            {/* Crown */}
            <path
              d="M19 18L23 9L32 15L41 9L45 18H19Z"
              stroke="url(#goldGrad)"
              strokeWidth="2.3"
              strokeLinejoin="round"
              fill="rgba(212,175,55,0.18)"
            />
            {/* Straw */}
            <path d="M36 18L39 7" stroke="url(#goldGrad)" strokeWidth="2.3" strokeLinecap="round" />
            {/* Cup + Stylized B */}
            <path
              d="M21 22H43L40 53C39.8 55.2 38 56.5 35.8 56.5H28.2C26 56.5 24.2 55.2 24 53L21 22Z"
              stroke="url(#goldGrad)"
              strokeWidth="2.3"
              fill="rgba(198,139,89,0.12)"
            />
            <text
              x="32"
              y="42"
              textAnchor="middle"
              fill="url(#goldGrad)"
              fontSize="18"
              fontWeight="700"
              fontFamily="Georgia, serif"
            >
              B
            </text>
            {/* Boba Pearls */}
            <circle cx="28" cy="51" r="2.1" fill="#D4AF37" />
            <circle cx="32.5" cy="52" r="2.1" fill="#F5D061" />
            <circle cx="36.5" cy="50.5" r="2.1" fill="#D4AF37" />
          </svg>
        </div>
      )}
      {showText && (
        <div className="leading-tight">
          <div className="font-display text-xl md:text-2xl font-bold tracking-wider gold-gradient-text">
            {settings.store_name || 'Boba Bliss'}
          </div>
          <div className="text-[10px] tracking-[0.22em] uppercase text-gold-300/70">
            {settings.tagline || 'Milk Tea • More Happiness'}
          </div>
        </div>
      )}
    </div>
  );
};
