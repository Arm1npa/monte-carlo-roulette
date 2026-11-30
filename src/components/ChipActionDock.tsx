import React from 'react';
import { Undo2, Trash2, RotateCcw, CopyPlus } from 'lucide-react';
import {
  CALL_BET_PRESETS,
  CHIP_DENOMINATIONS,
  ChipDenomination,
  formatCurrency,
} from '../game/rouletteEngine';
import { CasinoChip } from './CasinoChip';

interface ChipActionDockProps {
  selectedChip: ChipDenomination;
  balance: number;
  currentBet: number;
  potentialMaxPayout: number;
  canUndo: boolean;
  canRebet: boolean;
  isSpinning: boolean;
  onSelectChip: (chip: ChipDenomination) => void;
  onPlaceCallBet: (betIds: string[]) => void;
  onHoverCallBetNumbers: (nums: readonly number[] | undefined) => void;
  onUndo: () => void;
  onClear: () => void;
  onRebet: () => void;
  onDouble: () => void;
  onSpin: () => void;
}

export const ChipActionDock: React.FC<ChipActionDockProps> = ({
  selectedChip,
  balance,
  currentBet,
  potentialMaxPayout,
  canUndo,
  canRebet,
  isSpinning,
  onSelectChip,
  onPlaceCallBet,
  onHoverCallBetNumbers,
  onUndo,
  onClear,
  onRebet,
  onDouble,
  onSpin,
}) => {
  const canDouble = !isSpinning && currentBet > 0 && balance >= currentBet;

  return (
    <div className="flex flex-col gap-3.5 border-t border-[#E8C476]/20 pt-4">
      {/* Row 1: French Call Bet Quick Presets + Max Potential Payout */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium uppercase tracking-[0.14em] text-[#B7C9BE]">
            Call Bets
          </span>
          {CALL_BET_PRESETS.map((preset) => {
            const cost = preset.betIds.length * selectedChip;
            const affordable = balance >= cost && !isSpinning;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={!affordable}
                aria-label={`Place ${preset.name} call bet (${formatCurrency(cost)})`}
                onClick={() => onPlaceCallBet(preset.betIds)}
                onMouseEnter={() => onHoverCallBetNumbers(preset.coveredNumbers)}
                onMouseLeave={() => onHoverCallBetNumbers(undefined)}
                className="h-8 rounded border border-[#E8C476]/30 bg-[#07261A] px-2.5 text-xs font-medium text-[#EDE6D6] hover:border-[#F4D27A] hover:bg-[#0D3D2B] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#F4D27A]"
              >
                {preset.name}{' '}
                <span className="font-mono text-[11px] text-[#D4A44B] tabular-nums">
                  {formatCurrency(cost)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-[#A8BFB2] tabular-nums">
          {currentBet > 0 ? (
            <span>
              Max payout{' '}
              <strong className="font-mono font-semibold text-[#F4D27A]">
                {formatCurrency(potentialMaxPayout)}
              </strong>
            </span>
          ) : (
            <span>Click spots to wager · Right-click to remove</span>
          )}
        </div>
      </div>

      {/* Row 2: Tactile Chip Rack + Action Controls + Dominant Brass SPIN CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Chip Denomination Rack */}
        <div
          className="flex items-center gap-2 sm:gap-2.5"
          role="radiogroup"
          aria-label="Select Chip Value"
        >
          {CHIP_DENOMINATIONS.map((chip, idx) => {
            const isSelected = selectedChip === chip;
            return (
              <button
                key={chip}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={`Select $${chip} chip`}
                disabled={isSpinning}
                onClick={() => onSelectChip(chip)}
                title={`$${chip} Chip [${idx + 1}]`}
                className={`relative rounded-full p-0.5 transition-transform duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#F4D27A] ${
                  isSelected ? '-translate-y-1.5 scale-105' : 'hover:-translate-y-1'
                }`}
              >
                <CasinoChip value={chip} size="lg" selected={isSelected} />
              </button>
            );
          })}
        </div>

        {/* Table Action Buttons & Primary Spin CTA */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isSpinning || !canUndo}
            onClick={onUndo}
            aria-label="Undo last bet"
            title="Undo [Z]"
            className="inline-flex h-11 items-center gap-1.5 rounded-md border border-[#E8C476]/25 bg-[#09281C] px-3.5 text-sm font-medium text-[#EFEAE0] hover:border-[#E8C476]/70 hover:bg-[#103C2A] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#F4D27A]"
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
            <span>Undo</span>
          </button>

          <button
            type="button"
            disabled={isSpinning || currentBet === 0}
            onClick={onClear}
            aria-label="Clear all bets"
            className="inline-flex h-11 items-center gap-1.5 rounded-md border border-[#E8C476]/25 bg-[#09281C] px-3.5 text-sm font-medium text-[#EFEAE0] hover:border-[#E8C476]/70 hover:bg-[#103C2A] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#F4D27A]"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Clear</span>
          </button>

          <button
            type="button"
            disabled={isSpinning || !canRebet}
            onClick={onRebet}
            aria-label="Rebet previous round"
            title="Rebet [R]"
            className="inline-flex h-11 items-center gap-1.5 rounded-md border border-[#E8C476]/25 bg-[#09281C] px-3.5 text-sm font-medium text-[#EFEAE0] hover:border-[#E8C476]/70 hover:bg-[#103C2A] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#F4D27A]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Rebet</span>
          </button>

          <button
            type="button"
            disabled={!canDouble}
            onClick={onDouble}
            aria-label="Double all current bets"
            title="Double 2x [D]"
            className="inline-flex h-11 items-center gap-1.5 rounded-md border border-[#E8C476]/25 bg-[#09281C] px-3.5 text-sm font-medium text-[#EFEAE0] hover:border-[#E8C476]/70 hover:bg-[#103C2A] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#F4D27A]"
          >
            <CopyPlus className="h-4 w-4" aria-hidden="true" />
            <span>2x Bet</span>
          </button>

          <button
            type="button"
            disabled={isSpinning || currentBet === 0}
            onClick={(e) => {
              e.currentTarget.blur();
              onSpin();
            }}
            aria-label="Spin the Roulette Wheel"
            title="Spin Wheel [Space]"
            className="ml-1 inline-flex h-11 min-w-[120px] items-center justify-center rounded-md bg-[#D4A44B] px-7 text-base font-bold tracking-[0.14em] text-[#140E05] uppercase shadow-[0_6px_18px_rgba(212,164,75,0.34)] transition-transform duration-150 hover:bg-[#E5B861] active:scale-[0.98] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF4E8]"
          >
            {isSpinning ? 'Spinning' : 'Spin'}
          </button>
        </div>
      </div>
    </div>
  );
};
