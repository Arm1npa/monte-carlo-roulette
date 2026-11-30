import React, { useMemo, useState } from 'react';
import {
  BET_CATALOG,
  WinningSpotPayout,
  getNumberColor,
} from '../game/rouletteEngine';
import { CasinoChip } from './CasinoChip';
import { PayoutToast } from './PayoutToast';

interface BettingBoardProps {
  activeBets: Record<string, number>;
  isSpinning: boolean;
  winningNumber: number | null;
  externalHighlightedNumbers?: readonly number[];
  externalHighlightedSpotIds?: readonly string[];
  activeHighlightLabel?: string | null;
  payoutToasts?: Record<string, WinningSpotPayout>;
  payoutToastKey?: number;
  onPlaceBet: (betId: string) => void;
  onRemoveSpot: (betId: string) => void;
}

const DOZENS = [
  { id: 'doz_1', label: '1st 12', aria: 'Bet 1st 12 (1 to 12)' },
  { id: 'doz_2', label: '2nd 12', aria: 'Bet 2nd 12 (13 to 24)' },
  { id: 'doz_3', label: '3rd 12', aria: 'Bet 3rd 12 (25 to 36)' },
] as const;

const OUTSIDE_BETS = [
  { id: 'out_low', label: '1 – 18', aria: 'Bet Low 1 to 18', style: 'neutral' },
  { id: 'out_even', label: 'EVEN', aria: 'Bet Even', style: 'neutral' },
  { id: 'out_red', label: 'RED', aria: 'Bet Red', style: 'red' },
  { id: 'out_black', label: 'BLACK', aria: 'Bet Black', style: 'black' },
  { id: 'out_odd', label: 'ODD', aria: 'Bet Odd', style: 'neutral' },
  { id: 'out_high', label: '19 – 36', aria: 'Bet High 19 to 36', style: 'neutral' },
] as const;

export const BettingBoard: React.FC<BettingBoardProps> = ({
  activeBets,
  isSpinning,
  winningNumber,
  externalHighlightedNumbers,
  externalHighlightedSpotIds,
  activeHighlightLabel,
  payoutToasts,
  payoutToastKey = 0,
  onPlaceBet,
  onRemoveSpot,
}) => {
  const [hoveredBetId, setHoveredBetId] = useState<string | null>(null);

  const highlightedSet = useMemo(() => {
    const set = new Set<number>();
    if (hoveredBetId && BET_CATALOG[hoveredBetId]) {
      for (const n of BET_CATALOG[hoveredBetId].numbers) set.add(n);
    }
    if (externalHighlightedNumbers) {
      for (const n of externalHighlightedNumbers) set.add(n);
    }
    return set;
  }, [hoveredBetId, externalHighlightedNumbers]);

  const highlightedSpotSet = useMemo(() => {
    return new Set<string>(externalHighlightedSpotIds ?? []);
  }, [externalHighlightedSpotIds]);

  const handleSpotClick = (e: React.MouseEvent, betId: string) => {
    if (isSpinning) return;
    if (e.shiftKey) {
      onRemoveSpot(betId);
    } else {
      onPlaceBet(betId);
    }
  };

  const handleSpotContextMenu = (e: React.MouseEvent, betId: string) => {
    e.preventDefault();
    if (isSpinning) return;
    onRemoveSpot(betId);
  };

  const renderPlacedChip = (
    betId: string,
    size: 'xs' | 'sm' = 'sm',
    toastAlign: 'center' | 'left' | 'right' = 'center'
  ) => {
    const amount = activeBets[betId];
    const payout = !isSpinning ? payoutToasts?.[betId] : undefined;
    const isSpotHovered = hoveredBetId === betId && !isSpinning;

    if (!amount && !payout) return null;

    return (
      <>
        {amount ? (
          <span
            data-testid={`placed-chip-stack-${betId}`}
            className="chip-stack-anchor pointer-events-none absolute left-1/2 top-1/2 z-30 animate-chip-settle"
          >
            <span
              data-testid={`interactive-chip-visual-${betId}`}
              data-hovered={isSpotHovered ? 'true' : 'false'}
              className="chip-stack-interactive"
            >
              <CasinoChip
                value={amount}
                size={size}
                selected={isSpotHovered}
                stacked={amount > 5}
              />
            </span>
          </span>
        ) : payout ? (
          <span
            aria-hidden="true"
            className="chip-stack-anchor pointer-events-none absolute left-1/2 top-1/2 z-30 opacity-85"
          >
            <CasinoChip value={payout.stake} size={size} selected stacked={payout.stake > 5} />
          </span>
        ) : null}

        {payout && (
          <PayoutToast
            key={`${payoutToastKey}-${betId}`}
            payout={payout}
            compact={size === 'xs'}
            align={toastAlign}
          />
        )}
      </>
    );
  };

  const renderWinDolly = (num: number) => {
    if (winningNumber !== num || isSpinning) return null;
    return (
      <span
        aria-label={`Winning number ${num}`}
        className="pointer-events-none absolute right-1 top-1 z-40 flex h-4 w-4 items-center justify-center rounded-full border border-[#FFF5D6] bg-[#D4A44B] shadow-[0_2px_8px_rgba(0,0,0,0.75)]"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#FFF9E6]" />
      </span>
    );
  };

  // Precompute all 12x3 number cells with their interactive split/corner edge buttons
  const rows = [0, 1, 2]; // row 0 => 3,6..36; row 1 => 2,5..35; row 2 => 1,4..34
  const cols = Array.from({ length: 12 }, (_, i) => i);

  const hasGuideSpotHighlight = highlightedSpotSet.size > 0 || Boolean(activeHighlightLabel);

  return (
    <div
      data-testid="betting-board-root"
      data-guide-highlight-active={hasGuideSpotHighlight ? 'true' : 'false'}
      className="relative overflow-x-auto felt-scroll px-3 -mx-3 pt-8 pb-1 -mt-6"
    >
      {/* Active Guide Rule Spotlight Banner directly over top-right of the felt */}
      {activeHighlightLabel && (
        <div
          data-testid="board-guide-highlight-banner"
          className="mb-2.5 flex items-center justify-between gap-2 rounded-md border border-[#F4D27A] bg-[#241A0B]/95 px-3 py-1.5 text-xs font-semibold text-[#F4D27A] shadow-[0_6px_20px_rgba(0,0,0,0.65)]"
        >
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-[#F4D27A]" />
            <span>Guide Spotlight: {activeHighlightLabel}</span>
          </div>
          <span className="font-mono text-[11px] text-[#FAF4E8] tabular-nums">
            {highlightedSet.size} {highlightedSet.size === 1 ? 'pocket' : 'pockets'} highlighted
          </span>
        </div>
      )}

      <div
        className="min-w-[660px] select-none"
        role="region"
        aria-label="European Roulette Betting Table"
      >
        {/* TOP SECTION: Zero + 12x3 Numbers Grid + 2:1 Columns */}
        <div className="grid grid-cols-[56px_1fr_54px] gap-1.5">
          {/* ZERO CELL */}
          <button
            type="button"
            disabled={isSpinning}
            aria-label="Bet Straight 0"
            data-bet-id="num_0"
            data-guide-highlighted={
              highlightedSet.has(0) || highlightedSpotSet.has('num_0') ? 'true' : 'false'
            }
            onClick={(e) => handleSpotClick(e, 'num_0')}
            onContextMenu={(e) => handleSpotContextMenu(e, 'num_0')}
            onMouseEnter={() => setHoveredBetId('num_0')}
            onMouseLeave={() => setHoveredBetId(null)}
            className={`relative flex items-center justify-center rounded-l-lg border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#F4D27A] ${
              winningNumber === 0 && !isSpinning
                ? 'winning-spot border-[#F4D27A] bg-[#0B875B]'
                : highlightedSpotSet.has('num_0') || highlightedSet.has(0)
                ? 'z-20 border-[#F4D27A] bg-[#0FA972] ring-2 ring-[#F4D27A] shadow-[0_0_20px_rgba(244,210,122,0.55)]'
                : 'border-[#E8C476]/35 bg-[#076947] hover:bg-[#098057]'
            } ${isSpinning ? 'cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <span className="font-display text-2xl font-bold text-[#F7F3EB]">0</span>
            {renderWinDolly(0)}
            {renderPlacedChip('num_0', 'sm', 'left')}
          </button>

          {/* 12x3 NUMBER CELLS WITH SPLIT & CORNER HOTSPOTS */}
          <div className="grid grid-cols-12 grid-rows-3 gap-1">
            {rows.map((row) =>
              cols.map((col) => {
                const num = col * 3 + (3 - row);
                const color = getNumberColor(num);
                const betId = `num_${num}`;
                const isSpotHighlighted = highlightedSpotSet.has(betId);
                const isHighlighted = highlightedSet.has(num) || isSpotHighlighted;
                const isWinner = winningNumber === num && !isSpinning;

                // Split right: between num and num + 3 (cols 0..10)
                const rightSplitId = col < 11 ? `split_${num}_${num + 3}` : null;
                const rightSplitHighlighted =
                  rightSplitId !== null && highlightedSpotSet.has(rightSplitId);
                // Split bottom: between num - 1 and num (rows 0..1)
                const bottomSplitId = row < 2 ? `split_${num - 1}_${num}` : null;
                const bottomSplitHighlighted =
                  bottomSplitId !== null && highlightedSpotSet.has(bottomSplitId);
                // Corner bottom-right: (num-1, num, num+2, num+3) (col < 11 && row < 2)
                const cornerId =
                  col < 11 && row < 2
                    ? `corner_${num - 1}_${num}_${num + 2}_${num + 3}`
                    : null;
                const cornerHighlighted =
                  cornerId !== null && highlightedSpotSet.has(cornerId);

                return (
                  <div key={num} className="relative h-[54px] sm:h-[58px]">
                    {/* Primary Straight Number Button */}
                    <button
                      type="button"
                      disabled={isSpinning}
                      aria-label={`Bet Straight ${num} ${color === 'red' ? 'Red' : 'Black'}`}
                      data-bet-id={betId}
                      data-guide-highlighted={isHighlighted ? 'true' : 'false'}
                      onClick={(e) => handleSpotClick(e, betId)}
                      onContextMenu={(e) => handleSpotContextMenu(e, betId)}
                      onMouseEnter={() => setHoveredBetId(betId)}
                      onMouseLeave={() => setHoveredBetId(null)}
                      className={`relative flex h-full w-full items-center justify-center rounded-[5px] border font-semibold text-base sm:text-lg tabular-nums transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#F4D27A] ${
                        color === 'red'
                          ? isHighlighted
                            ? 'z-10 bg-[#EF4444] border-[#F4D27A] ring-2 ring-[#F4D27A] shadow-[0_0_16px_rgba(244,210,122,0.5)]'
                            : 'bg-[#A61B1B] border-[#E8C476]/30 hover:bg-[#C62222]'
                          : isHighlighted
                          ? 'z-10 bg-[#2C3A4E] border-[#F4D27A] ring-2 ring-[#F4D27A] shadow-[0_0_16px_rgba(244,210,122,0.5)]'
                          : 'bg-[#121821] border-[#E8C476]/30 hover:bg-[#1E2734]'
                      } ${isWinner ? 'winning-spot z-20 border-[#F4D27A]' : ''} ${
                        isSpinning ? 'cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      <span className="text-[#F7F3EB]">{num}</span>
                      {renderWinDolly(num)}
                      {renderPlacedChip(betId)}
                    </button>

                    {/* Horizontal Split Hotspot (Right Border) */}
                    {rightSplitId && (
                      <button
                        type="button"
                        disabled={isSpinning}
                        aria-label={`Bet ${BET_CATALOG[rightSplitId].label}`}
                        data-bet-id={rightSplitId}
                        data-guide-highlighted={rightSplitHighlighted ? 'true' : 'false'}
                        onClick={(e) => handleSpotClick(e, rightSplitId)}
                        onContextMenu={(e) => handleSpotContextMenu(e, rightSplitId)}
                        onMouseEnter={() => setHoveredBetId(rightSplitId)}
                        onMouseLeave={() => setHoveredBetId(null)}
                        className={`absolute -right-[7px] top-[9px] bottom-[9px] z-20 w-[10px] rounded-full transition-all cursor-pointer disabled:cursor-not-allowed ${
                          rightSplitHighlighted
                            ? 'bg-[#F4D27A] ring-2 ring-[#FAF4E8] shadow-[0_0_14px_rgba(244,210,122,0.95)]'
                            : 'bg-transparent hover:bg-[#F4D27A]/40 focus-visible:bg-[#F4D27A]/60'
                        }`}
                      >
                        {renderPlacedChip(rightSplitId, 'xs')}
                      </button>
                    )}

                    {/* Vertical Split Hotspot (Bottom Border) */}
                    {bottomSplitId && (
                      <button
                        type="button"
                        disabled={isSpinning}
                        aria-label={`Bet ${BET_CATALOG[bottomSplitId].label}`}
                        data-bet-id={bottomSplitId}
                        data-guide-highlighted={bottomSplitHighlighted ? 'true' : 'false'}
                        onClick={(e) => handleSpotClick(e, bottomSplitId)}
                        onContextMenu={(e) => handleSpotContextMenu(e, bottomSplitId)}
                        onMouseEnter={() => setHoveredBetId(bottomSplitId)}
                        onMouseLeave={() => setHoveredBetId(null)}
                        className={`absolute -bottom-[7px] left-[9px] right-[9px] z-20 h-[10px] rounded-full transition-all cursor-pointer disabled:cursor-not-allowed ${
                          bottomSplitHighlighted
                            ? 'bg-[#F4D27A] ring-2 ring-[#FAF4E8] shadow-[0_0_14px_rgba(244,210,122,0.95)]'
                            : 'bg-transparent hover:bg-[#F4D27A]/40 focus-visible:bg-[#F4D27A]/60'
                        }`}
                      >
                        {renderPlacedChip(bottomSplitId, 'xs')}
                      </button>
                    )}

                    {/* 4-Number Corner Intersection Hotspot */}
                    {cornerId && (
                      <button
                        type="button"
                        disabled={isSpinning}
                        aria-label={`Bet ${BET_CATALOG[cornerId].label}`}
                        data-bet-id={cornerId}
                        data-guide-highlighted={cornerHighlighted ? 'true' : 'false'}
                        onClick={(e) => handleSpotClick(e, cornerId)}
                        onContextMenu={(e) => handleSpotContextMenu(e, cornerId)}
                        onMouseEnter={() => setHoveredBetId(cornerId)}
                        onMouseLeave={() => setHoveredBetId(null)}
                        className={`absolute -bottom-[8px] -right-[8px] z-30 h-[12px] w-[12px] rounded-full transition-all cursor-pointer disabled:cursor-not-allowed ${
                          cornerHighlighted
                            ? 'scale-125 bg-[#F4D27A] ring-2 ring-[#FAF4E8] shadow-[0_0_16px_rgba(244,210,122,1)]'
                            : 'bg-transparent hover:bg-[#F4D27A]/70 focus-visible:bg-[#F4D27A]'
                        }`}
                      >
                        {renderPlacedChip(cornerId, 'xs')}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* 2:1 COLUMN BETS */}
          <div className="grid grid-rows-3 gap-1">
            {[3, 2, 1].map((colIdx) => {
              const betId = `col_${colIdx}`;
              const isColHighlighted = highlightedSpotSet.has(betId);
              return (
                <button
                  key={betId}
                  type="button"
                  disabled={isSpinning}
                  aria-label={`Bet Column ${colIdx} (2 to 1)`}
                  data-bet-id={betId}
                  data-guide-highlighted={isColHighlighted ? 'true' : 'false'}
                  onClick={(e) => handleSpotClick(e, betId)}
                  onContextMenu={(e) => handleSpotContextMenu(e, betId)}
                  onMouseEnter={() => setHoveredBetId(betId)}
                  onMouseLeave={() => setHoveredBetId(null)}
                  className={`relative flex items-center justify-center rounded-r-md border text-xs sm:text-sm font-semibold tracking-wide transition-all duration-150 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#F4D27A] ${
                    isColHighlighted
                      ? 'z-20 border-[#F4D27A] bg-[#166043] text-[#FFF9E6] ring-2 ring-[#F4D27A] shadow-[0_0_18px_rgba(244,210,122,0.55)]'
                      : 'border-[#E8C476]/35 bg-[#082C1E]/80 text-[#E8DEC8] hover:border-[#E8C476] hover:bg-[#0E4631]'
                  }`}
                >
                  <span>2:1</span>
                  {renderPlacedChip(betId, 'sm', 'right')}
                </button>
              );
            })}
          </div>
        </div>

        {/* DOZENS ROW (aligned strictly beneath the 12 number columns) */}
        <div className="mt-1.5 grid grid-cols-[56px_1fr_54px] gap-1.5">
          <div aria-hidden="true" />
          <div className="grid grid-cols-3 gap-1">
            {DOZENS.map((d) => {
              const isDozenHighlighted = highlightedSpotSet.has(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  disabled={isSpinning}
                  aria-label={d.aria}
                  data-bet-id={d.id}
                  data-guide-highlighted={isDozenHighlighted ? 'true' : 'false'}
                  onClick={(e) => handleSpotClick(e, d.id)}
                  onContextMenu={(e) => handleSpotContextMenu(e, d.id)}
                  onMouseEnter={() => setHoveredBetId(d.id)}
                  onMouseLeave={() => setHoveredBetId(null)}
                  className={`relative flex h-11 items-center justify-center rounded-[5px] border text-sm font-semibold tracking-wide transition-all duration-150 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#F4D27A] ${
                    isDozenHighlighted
                      ? 'z-20 border-[#F4D27A] bg-[#166043] text-[#FFF9E6] ring-2 ring-[#F4D27A] shadow-[0_0_18px_rgba(244,210,122,0.55)]'
                      : 'border-[#E8C476]/35 bg-[#082C1E]/85 text-[#F4EFE6] hover:border-[#E8C476] hover:bg-[#0E4631]'
                  }`}
                >
                  <span>{d.label}</span>
                  {renderPlacedChip(d.id)}
                </button>
              );
            })}
          </div>
          <div aria-hidden="true" />
        </div>

        {/* EVEN-MONEY OUTSIDE BETS ROW */}
        <div className="mt-1.5 grid grid-cols-[56px_1fr_54px] gap-1.5">
          <div aria-hidden="true" />
          <div className="grid grid-cols-6 gap-1">
            {OUTSIDE_BETS.map((b) => {
              const isOutsideHighlighted = highlightedSpotSet.has(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={isSpinning}
                  aria-label={b.aria}
                  data-bet-id={b.id}
                  data-guide-highlighted={isOutsideHighlighted ? 'true' : 'false'}
                  onClick={(e) => handleSpotClick(e, b.id)}
                  onContextMenu={(e) => handleSpotContextMenu(e, b.id)}
                  onMouseEnter={() => setHoveredBetId(b.id)}
                  onMouseLeave={() => setHoveredBetId(null)}
                  className={`relative flex h-12 items-center justify-center gap-1.5 rounded-[5px] border text-xs sm:text-sm font-semibold tracking-wider transition-all duration-150 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#F4D27A] ${
                    isOutsideHighlighted
                      ? b.style === 'red'
                        ? 'z-20 border-[#F4D27A] bg-[#DC2626] text-[#FFF9E6] ring-2 ring-[#F4D27A] shadow-[0_0_18px_rgba(244,210,122,0.6)]'
                        : b.style === 'black'
                        ? 'z-20 border-[#F4D27A] bg-[#2C3A4E] text-[#FFF9E6] ring-2 ring-[#F4D27A] shadow-[0_0_18px_rgba(244,210,122,0.6)]'
                        : 'z-20 border-[#F4D27A] bg-[#166043] text-[#FFF9E6] ring-2 ring-[#F4D27A] shadow-[0_0_18px_rgba(244,210,122,0.6)]'
                      : b.style === 'red'
                      ? 'border-[#E8C476]/40 bg-[#961919] text-[#FFF8F0] hover:border-[#F4D27A] hover:bg-[#B41E1E]'
                      : b.style === 'black'
                      ? 'border-[#E8C476]/40 bg-[#121821] text-[#F4EFE6] hover:border-[#F4D27A] hover:bg-[#1E2734]'
                      : 'border-[#E8C476]/35 bg-[#082C1E]/85 text-[#F4EFE6] hover:border-[#E8C476] hover:bg-[#0E4631]'
                  }`}
                >
                  {b.style === 'red' && (
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 rotate-45 bg-[#EF4444] border border-[#FECACA]/60"
                    />
                  )}
                  {b.style === 'black' && (
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 rotate-45 bg-[#334155] border border-[#CBD5E1]/50"
                    />
                  )}
                  <span className="whitespace-nowrap">{b.label}</span>
                  {renderPlacedChip(b.id)}
                </button>
              );
            })}
          </div>
          <div aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};
