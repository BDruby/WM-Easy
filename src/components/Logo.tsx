import React from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  theme?: 'auto' | 'dark' | 'light';
}

export default function Logo({
  className = '',
  size = 'md',
  showTagline = true,
  theme = 'auto',
}: LogoProps) {
  const iconSizes = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-3xl',
  };

  const taglineSizes = {
    sm: 'text-[9px]',
    md: 'text-[10px]',
    lg: 'text-xs',
  };

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      {/* Precision Dual-Season & Eco Thermal Shield Vector Icon */}
      <div className={`relative ${iconSizes[size]} flex-shrink-0 group-hover:scale-105 transition-transform duration-300`}>
        <svg
          viewBox="0 0 100 115"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full filter drop-shadow-[0_4px_14px_rgba(0,240,255,0.2)]"
        >
          <defs>
            {/* Outer Fortress Armor Gradient */}
            <linearGradient id="armorFortressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0284C7" />
              <stop offset="50%" stopColor="#0B132B" />
              <stop offset="100%" stopColor="#070D1E" />
            </linearGradient>

            {/* Winter Cold Protection (Ice Blue Stream) */}
            <linearGradient id="winterColdGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#00F0FF" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>

            {/* Summer Heat Repulsion (Solar Amber / Flame Stream) */}
            <linearGradient id="summerHeatGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFA000" />
              <stop offset="100%" stopColor="#FF5A1F" />
            </linearGradient>

            {/* Shield Border Multi-Spectral Gradient */}
            <linearGradient id="shieldSpectralGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00F0FF" />
              <stop offset="45%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#FF5A1F" />
            </linearGradient>

            {/* Eco Low-Carbon Center Leaf / Energy Spark Gradient */}
            <linearGradient id="ecoEnergyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>

          {/* 1. Outer Heavy Fortress Shield Contour (Armor Foundation) */}
          <path
            d="M50 3 L92 20 C92 65 68 95 50 110 C32 95 8 65 8 20 Z"
            fill="url(#armorFortressGrad)"
            stroke="url(#shieldSpectralGrad)"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />

          {/* 2. Inner Insulation Chamber Plate */}
          <path
            d="M50 12 L84 26 C84 62 63 87 50 99 C37 87 16 62 16 26 Z"
            fill="#0B132B"
            fillOpacity="0.85"
            stroke="rgba(255, 255, 255, 0.12)"
            strokeWidth="1.5"
          />

          {/* 3. Left Wing: Winter Warmth Preservation & Anti-Condensation Flow */}
          <path
            d="M50 22 C42 22 28 36 28 54 C28 72 40 86 50 92 C48 80 40 70 40 54 C40 38 48 26 50 22 Z"
            fill="url(#winterColdGrad)"
            opacity="0.95"
          />

          {/* 4. Right Wing: Summer Solar Heat Repulsion & Flame Retardancy */}
          <path
            d="M50 22 C58 22 72 36 72 54 C72 72 60 86 50 92 C52 80 60 70 60 54 C60 38 52 26 50 22 Z"
            fill="url(#summerHeatGrad)"
            opacity="0.95"
          />

          {/* 5. Center Core: Eco Energy-Saving Nucleus / Green Carbon Spark */}
          <path
            d="M50 38 C50 38 58 48 58 58 C58 65 54 70 50 72 C46 70 42 65 42 58 C42 48 50 38 50 38 Z"
            fill="url(#ecoEnergyGrad)"
          />
          <circle cx="50" cy="58" r="3.5" fill="#FFFFFF" opacity="0.95" />
        </svg>
      </div>

      {/* Typography */}
      <div className="flex flex-col">
        <span
          className={`font-black tracking-tight ${textSizes[size]} font-sans flex items-center leading-none text-slate-900 dark:text-white`}
        >
          ARMOR<span className="text-brand-accent ml-0.5">THERM</span>
        </span>
        {showTagline && (
          <span
            className={`tracking-[0.16em] uppercase font-bold ${taglineSizes[size]} mt-1 text-slate-500 dark:text-slate-400`}
          >
            All-Season Climate & Eco Shield
          </span>
        )}
      </div>
    </div>
  );
}
