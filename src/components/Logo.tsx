import React from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  theme?: 'auto' | 'dark' | 'light';
  subtitle?: string;
}

/**
 * Official ArmorTherm Industrial Emblem & Condensed Wordmark
 * Precision vector redraw inspired by the quilted-armor + flame shield mark:
 * - Left chamber: diagonal quilted armor / thermal insulation matrix
 * - Right chamber: bold protective thermal flame
 * - Typography: Condensed bold ARMORTHERM stacked over wide-tracked INSULATION
 */
export default function Logo({
  className = '',
  size = 'md',
  showTagline = true,
  theme = 'light',
  subtitle = 'INSULATION',
}: LogoProps) {
  const isDarkSurface = theme === 'dark';

  const iconSizes = {
    sm: 'w-8 h-9',
    md: 'w-10 h-11',
    lg: 'w-12 h-14',
  };

  const wordmarkSizes = {
    sm: 'text-[21px]',
    md: 'text-[26px]',
    lg: 'text-[34px]',
  };

  const taglineSizes = {
    sm: 'text-[9px] tracking-[0.28em]',
    md: 'text-[10.5px] tracking-[0.34em]',
    lg: 'text-[12px] tracking-[0.38em]',
  };

  const shieldColor = isDarkSurface ? '#E04B22' : '#C83E1B';
  const cutoutColor = isDarkSurface ? '#16181A' : '#FFFFFF';

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      {/* Quilted-Armor & Thermal Flame Shield Vector Emblem */}
      <div className={`relative ${iconSizes[size]} flex-shrink-0`}>
        <svg
          viewBox="0 0 100 112"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
          aria-hidden="true"
        >
          {/* Outer Bold Shield Silhouette */}
          <path
            d="M50 3L92 16.5V52.5C92 78.5 73.5 97.5 50 109C26.5 97.5 8 78.5 8 52.5V16.5L50 3Z"
            fill={shieldColor}
          />

          {/* Right-Upper Dark Flame Chamber Cutout */}
          <path
            d="M50 13L83 23.5V52C83 68.5 73.5 82.5 57.5 92L50 84.5V13Z"
            fill={cutoutColor}
          />

          {/* Quilted Thermal Armor Grid Grooves on Left Half */}
          <path
            d="M12 46C22 39 34 29 45 14"
            stroke={cutoutColor}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M15 65C29 56 41 44 50 31"
            stroke={cutoutColor}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M27 84C37 76 45 67 52 57"
            stroke={cutoutColor}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M27 25C32 45 41 64 56 80"
            stroke={cutoutColor}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M14 48C22 62 34 76 50 91"
            stroke={cutoutColor}
            strokeWidth="4.2"
            strokeLinecap="round"
          />

          {/* Bottom-Right Diagonal Armor Mesh Accent */}
          <path
            d="M58 84L68 74M63 89L73 79M60 76L71 87"
            stroke={cutoutColor}
            strokeWidth="3.2"
            strokeLinecap="round"
          />

          {/* Bold Stylized 3-Tongue Industrial Flame inside Right Chamber */}
          <path
            d="M65.5 23C65.5 23 73 32.5 73 41.5C73 45.2 71.8 48.2 70 50.5C72.8 47.6 74.8 42.5 75.5 38.2C79 44.5 79.8 53 76.2 60.2C73.2 66.2 67.5 69.5 62.5 70.5C64.2 66.8 64.5 62 62 58.2C60.2 55.5 57.8 54 57.8 54C57.8 54 58.6 58.2 56.5 61.2C54.2 58.5 52.8 54 53 48.5C53.2 42 56.5 36.8 59.2 33.8C58.8 37.5 60 40.5 61.8 42C61 35 62.5 28.5 65.5 23Z"
            fill={shieldColor}
          />
          {/* Inner Flame Cutout Drop */}
          <path
            d="M65.8 48.5C68.2 52 68.5 56.8 66 60.2C64.2 57.5 64 53 65.8 48.5Z"
            fill={cutoutColor}
          />
        </svg>
      </div>

      {/* Condensed Industrial Wordmark */}
      <div className="flex flex-col justify-center">
        <span
          className={`font-brand font-extrabold uppercase tracking-[0.04em] leading-[0.95] ${wordmarkSizes[size]} ${
            isDarkSurface ? 'text-white' : 'text-ink'
          }`}
        >
          ARMORTHERM
        </span>
        {showTagline && (
          <span
            className={`font-display font-bold uppercase leading-none mt-1 ${taglineSizes[size]} ${
              isDarkSurface ? 'text-stone-300' : 'text-graphite'
            }`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
