import React from 'react';
import { formatChipLabel } from '../game/rouletteEngine';

interface ChipTheme {
  outer: string;
  inner: string;
  stripe: string;
  text: string;
  ring: string;
}

export function getChipTheme(value: number): ChipTheme {
  if (value >= 1000) {
    return {
      outer: '#C8963E',
      inner: '#1B140A',
      stripe: '#FAF0D7',
      text: '#F7DF9E',
      ring: '#E8C476',
    };
  }
  if (value >= 500) {
    return {
      outer: '#6D28D9',
      inner: '#3B0764',
      stripe: '#F5E1A4',
      text: '#F8F5EE',
      ring: '#D8B4FE',
    };
  }
  if (value >= 100) {
    return {
      outer: '#1E2530',
      inner: '#0E1218',
      stripe: '#E2B857',
      text: '#F6E2B3',
      ring: '#C9A14A',
    };
  }
  if (value >= 25) {
    return {
      outer: '#047857',
      inner: '#064E3B',
      stripe: '#F3EFE6',
      text: '#F8FAFC',
      ring: '#6EE7B7',
    };
  }
  if (value >= 5) {
    return {
      outer: '#B91C1C',
      inner: '#7F1D1D',
      stripe: '#F5EFE6',
      text: '#FFFFFF',
      ring: '#FCA5A5',
    };
  }
  return {
    outer: '#1D4ED8',
    inner: '#1E3A8A',
    stripe: '#F8FAFC',
    text: '#FFFFFF',
    ring: '#93C5FD',
  };
}

interface CasinoChipProps {
  value: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  selected?: boolean;
  stacked?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: { px: 24, font: 8 },
  sm: { px: 30, font: 9.5 },
  md: { px: 36, font: 11 },
  lg: { px: 54, font: 14 },
} as const;

export const CasinoChip: React.FC<CasinoChipProps> = ({
  value,
  size = 'md',
  selected = false,
  stacked = false,
  className = '',
}) => {
  const theme = getChipTheme(value);
  const { px, font } = SIZE_MAP[size];
  const label = formatChipLabel(value);
  const adjustedFont = label.length >= 4 ? font * 0.78 : label.length === 3 ? font * 0.88 : font;

  return (
    <span
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: px, height: px }}
    >
      {/* Subtle bottom stack rim when multiple chips are stacked */}
      {stacked && (
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full translate-y-[2.5px] opacity-85"
          style={{
            backgroundColor: theme.inner,
            boxShadow: '0 3px 6px rgba(0, 0, 0, 0.7)',
          }}
        />
      )}
      <svg
        width={px}
        height={px}
        viewBox="0 0 64 64"
        className="relative block drop-shadow-[0_3px_5px_rgba(0,0,0,0.65)]"
        aria-hidden="true"
      >
        {/* Active brass halo */}
        {selected && (
          <circle
            cx="32"
            cy="32"
            r="31"
            fill="none"
            stroke="#F4D27A"
            strokeWidth="2.5"
          />
        )}
        {/* Outer clay disc */}
        <circle cx="32" cy="32" r="29" fill={theme.outer} />

        {/* 8 authentic casino edge spots */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <rect
            key={deg}
            x="29"
            y="3"
            width="6"
            height="7.5"
            rx="1.5"
            fill={theme.stripe}
            transform={`rotate(${deg} 32 32)`}
          />
        ))}

        {/* Inner recessed ring */}
        <circle
          cx="32"
          cy="32"
          r="20.5"
          fill={theme.inner}
          stroke={theme.ring}
          strokeWidth="1.4"
          strokeDasharray="3 2"
        />

        {/* Center inlay highlight */}
        <circle
          cx="32"
          cy="32"
          r="17"
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1"
        />

        {/* Denomination numeral */}
        <text
          x="32"
          y="33.5"
          textAnchor="middle"
          dominantBaseline="central"
          fill={theme.text}
          fontFamily="JetBrains Mono, monospace"
          fontWeight="700"
          fontSize={(adjustedFont / px) * 64}
        >
          {label}
        </text>
      </svg>
    </span>
  );
};
