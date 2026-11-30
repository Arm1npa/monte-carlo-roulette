import React from 'react';
import { WinningSpotPayout, formatCurrency } from '../game/rouletteEngine';

interface PayoutToastProps {
  payout: WinningSpotPayout;
  compact?: boolean;
  align?: 'center' | 'left' | 'right';
}

/**
 * Brief floating toast anchored directly above a winning chip stack on the betting table.
 * Non-interactive (`pointer-events-none`) so players can immediately place next-round chips.
 */
export const PayoutToast: React.FC<PayoutToastProps> = ({
  payout,
  compact = false,
  align = 'center',
}) => {
  const isBigHit = payout.profit >= payout.stake * 8;
  const alignClass =
    align === 'left'
      ? 'left-0 [--toast-tx:0%]'
      : align === 'right'
      ? 'right-0 [--toast-tx:0%]'
      : 'left-1/2 [--toast-tx:-50%]';

  return (
    <span
      role="status"
      data-testid="payout-toast"
      data-bet-id={payout.betId}
      aria-label={`Won ${formatCurrency(payout.totalReturn)} on ${payout.label}`}
      className={`pointer-events-none absolute top-0 z-50 inline-flex flex-col items-center whitespace-nowrap rounded border shadow-[0_8px_20px_rgba(0,0,0,0.82)] animate-payout-toast ${alignClass} ${
        isBigHit
          ? 'border-[#FCE59E] bg-[#2D1F07] px-2.5 py-1'
          : 'border-[#5CE1A4]/80 bg-[#0A261B] px-2 py-0.5'
      } ${compact ? 'text-[11px]' : 'text-xs'}`}
    >
      <span
        className={`font-mono font-bold tabular-nums leading-tight ${
          isBigHit ? 'text-[#FDE68A]' : 'text-[#6EE7B7]'
        }`}
      >
        +{formatCurrency(payout.totalReturn)}
      </span>
      {!compact && (
        <span className="font-mono text-[9.5px] font-medium tabular-nums leading-none text-[#D8D3C6]">
          net +{formatCurrency(payout.profit)}
        </span>
      )}
    </span>
  );
};
