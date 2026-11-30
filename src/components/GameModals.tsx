import React from 'react';
import { RouletteState, formatCurrency } from '../game/rouletteEngine';

interface PauseModalProps {
  state: RouletteState;
  onResume: () => void;
  onOpenGuide: () => void;
  onRefill: () => void;
  onResetSession: () => void;
  onReturnTitle: () => void;
}

const PAYOUT_ROWS = [
  { name: 'Straight Up (Single Number)', odds: '35 : 1', chance: '2.7%' },
  { name: 'Split (2 Adjacent Numbers)', odds: '17 : 1', chance: '5.4%' },
  { name: 'Corner (4-Number Intersection)', odds: '8 : 1', chance: '10.8%' },
  { name: 'Column / Dozen (12 Numbers)', odds: '2 : 1', chance: '32.4%' },
  { name: 'Red / Black · Even / Odd · High / Low', odds: '1 : 1', chance: '48.6%' },
] as const;

export const PauseModal: React.FC<PauseModalProps> = ({
  state,
  onResume,
  onOpenGuide,
  onRefill,
  onResetSession,
  onReturnTitle,
}) => {
  const netSession = state.totalReturned - state.totalWagered;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-[#D4A44B]/40 bg-[#101815] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.8)]">
        <div className="flex items-center justify-between border-b border-[#E8C476]/15 pb-4">
          <h2
            id="pause-modal-title"
            className="font-display text-xl font-bold tracking-wider text-[#FAF4E8]"
          >
            Table Rules & Session
          </h2>
          <button
            type="button"
            onClick={onResume}
            aria-label="Close Rules and Resume"
            className="rounded px-2.5 py-1 text-sm font-medium text-[#C2BEB4] hover:bg-white/10 hover:text-[#FAF4E8] cursor-pointer"
          >
            Esc
          </button>
        </div>

        {/* Session Stats */}
        <div className="mt-4 grid grid-cols-3 gap-3 border-b border-[#E8C476]/15 pb-5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#9A958A]">
              Spins
            </p>
            <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#FAF4E8]">
              {state.totalSpins}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#9A958A]">
              Biggest Win
            </p>
            <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#E8C476]">
              {formatCurrency(state.biggestWin)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#9A958A]">
              Session Net
            </p>
            <p
              className={`mt-0.5 font-mono text-lg font-bold tabular-nums ${
                netSession >= 0 ? 'text-[#5CE1A4]' : 'text-[#F87171]'
              }`}
            >
              {netSession >= 0 ? `+${formatCurrency(netSession)}` : `-${formatCurrency(Math.abs(netSession))}`}
            </p>
          </div>
        </div>

        {/* European Payout Table */}
        <div className="mt-4">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D4A44B]">
              European Roulette Payouts
            </p>
            <button
              type="button"
              onClick={onOpenGuide}
              className="text-xs font-semibold text-[#F4D27A] underline-offset-4 hover:underline cursor-pointer"
            >
              Open Full Interactive Guide →
            </button>
          </div>
          <div className="divide-y divide-white/8 text-sm">
            {PAYOUT_ROWS.map((row) => (
              <div key={row.name} className="flex items-center justify-between py-2">
                <span className="text-[#DCD7CD]">{row.name}</span>
                <span className="font-mono font-semibold tabular-nums text-[#F4D27A]">
                  {row.odds}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-xs text-[#9A958A]">
            Tip: Click borders between numbers for Split bets, intersections for Corners, or right-click any spot to remove its chips.
          </p>
        </div>

        {/* Modal Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onReturnTitle}
            className="h-10 rounded-md border border-white/15 bg-transparent px-4 text-sm font-medium text-[#C2BEB4] hover:border-white/30 hover:text-[#FAF4E8] cursor-pointer whitespace-nowrap"
          >
            Title
          </button>
          <button
            type="button"
            onClick={onResetSession}
            className="h-10 rounded-md border border-white/15 bg-[#192420] px-4 text-sm font-medium text-[#E8E2D6] hover:border-[#D4A44B]/60 cursor-pointer whitespace-nowrap"
          >
            Reset Session
          </button>
          <button
            type="button"
            onClick={onRefill}
            className="h-10 rounded-md border border-[#D4A44B]/45 bg-[#1B2C24] px-4 text-sm font-semibold text-[#F4D27A] hover:bg-[#23382E] cursor-pointer whitespace-nowrap"
          >
            Refill +$1,000
          </button>
          <button
            type="button"
            onClick={onResume}
            className="h-10 rounded-md bg-[#D4A44B] px-5 text-sm font-bold text-[#140E05] hover:bg-[#E4B861] cursor-pointer whitespace-nowrap"
          >
            Resume
          </button>
        </div>
      </div>
    </div>
  );
};

interface OutOfFundsModalProps {
  state: RouletteState;
  onRefillAndContinue: () => void;
  onStartFresh: () => void;
}

export const OutOfFundsModal: React.FC<OutOfFundsModalProps> = ({
  state,
  onRefillAndContinue,
  onStartFresh,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bankrupt-modal-title"
    >
      <div className="w-full max-w-md rounded-lg border border-[#D4A44B]/50 bg-[#111916] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4A44B]">
          Simulated Bankroll Empty
        </p>
        <h2
          id="bankrupt-modal-title"
          className="mt-1 font-display text-2xl font-bold text-[#FAF4E8]"
        >
          Out of Chips
        </h2>
        <p className="mt-2 text-sm text-[#B8B4A9]">
          Your simulated balance reached $0. Top up with free simulated chips to keep playing or start a fresh session.
        </p>

        <div className="mt-5 grid grid-cols-3 gap-3 border-y border-white/10 py-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#9A958A]">Spins</p>
            <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#FAF4E8]">
              {state.totalSpins}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#9A958A]">Wagered</p>
            <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#FAF4E8]">
              {formatCurrency(state.totalWagered)}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#9A958A]">Best Win</p>
            <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#E8C476]">
              {formatCurrency(state.biggestWin)}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onStartFresh}
            className="h-11 rounded-md border border-white/15 bg-transparent px-4 text-sm font-semibold text-[#D6D1C6] hover:border-white/35 cursor-pointer whitespace-nowrap"
          >
            New Session
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onRefillAndContinue}
            className="h-11 rounded-md bg-[#D4A44B] px-6 text-sm font-bold text-[#140E05] hover:bg-[#E4B861] cursor-pointer whitespace-nowrap"
          >
            Refill $1,000 & Continue
          </button>
        </div>
      </div>
    </div>
  );
};
