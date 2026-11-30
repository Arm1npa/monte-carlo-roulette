import React from 'react';
import {
  STARTING_BANKROLL_OPTIONS,
  formatCurrency,
} from '../game/rouletteEngine';

export interface SavedSessionSummary {
  balance: number;
  activeBetTotal: number;
  totalSpins: number;
}

interface TitleOverlayProps {
  selectedBankroll: number;
  savedSessionInfo?: SavedSessionSummary | null;
  onSelectBankroll: (amount: number) => void;
  onStart: () => void;
  onResumeSaved?: () => void;
  onOpenGuide: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  selectedBankroll,
  savedSessionInfo,
  onSelectBankroll,
  onStart,
  onResumeSaved,
  onOpenGuide,
}) => {
  return (
    <div className="relative z-10 flex w-full max-w-[1320px] flex-1 flex-col justify-between px-6 py-8 sm:px-10 lg:px-14">
      <div className="my-auto grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        {/* Left Calm Negative-Space Column: Emblem Lockup, Bankroll Picker & Enter Table CTA */}
        <div className="flex flex-col items-start lg:col-span-6">
          {/* Custom Inline SVG Casino Crest & Display Lockup */}
          <div className="mb-5 flex items-center gap-4">
            <svg
              width="52"
              height="52"
              viewBox="0 0 64 64"
              aria-hidden="true"
              className="shrink-0"
            >
              <circle
                cx="32"
                cy="32"
                r="29"
                fill="#160C06"
                stroke="#D4A44B"
                strokeWidth="2.2"
              />
              <circle
                cx="32"
                cy="32"
                r="21"
                fill="none"
                stroke="#E8C476"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
              <path
                d="M32 13 L35.5 28.5 L51 32 L35.5 35.5 L32 51 L28.5 35.5 L13 32 L28.5 28.5 Z"
                fill="#D4A44B"
              />
              <circle cx="32" cy="32" r="4.5" fill="#FAF4E8" />
            </svg>
            <div>
              <p className="text-xs font-medium tracking-[0.22em] text-[#D4A44B] uppercase">
                Single-Zero European Table
              </p>
              <h1 className="font-display text-3xl font-bold tracking-[0.06em] text-[#FAF4E8] sm:text-5xl text-balance">
                MONTE CARLO
              </h1>
            </div>
          </div>

          <p className="mb-6 max-w-md text-base leading-relaxed text-[#C2BEB4]">
            Place straight, split, corner, outside, and French call bets with simulated funds on an authentic 37-pocket European wheel.
          </p>

          {/* Saved Session Resume Banner (when a persisted session exists in localStorage) */}
          {savedSessionInfo && onResumeSaved && (
            <div
              data-testid="saved-session-banner"
              className="mb-6 w-full max-w-md rounded-lg border border-[#D4A44B]/45 bg-[#12221B] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#F4D27A]">
                  Saved Session Available
                </span>
                <span className="font-mono text-xs text-[#9FB0A6] tabular-nums">
                  {savedSessionInfo.totalSpins}{' '}
                  {savedSessionInfo.totalSpins === 1 ? 'spin' : 'spins'}
                  {savedSessionInfo.activeBetTotal > 0
                    ? ` · ${formatCurrency(savedSessionInfo.activeBetTotal)} on felt`
                    : ''}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-[#A8B8AF]">Bankroll: </span>
                  <strong className="font-mono text-base font-bold text-[#FAF4E8] tabular-nums">
                    {formatCurrency(savedSessionInfo.balance)}
                  </strong>
                </div>
                <button
                  type="button"
                  data-testid="resume-saved-session-btn"
                  onClick={onResumeSaved}
                  className="h-9 rounded-md bg-[#D4A44B] px-4 text-xs font-bold uppercase tracking-wider text-[#120D06] hover:bg-[#E4B861] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Resume Session
                </button>
              </div>
            </div>
          )}

          {/* Starting Simulated Bankroll Selector */}
          <div className="mb-7 w-full max-w-md">
            <p className="mb-2.5 text-xs font-medium tracking-wider text-[#A8A399] uppercase">
              {savedSessionInfo
                ? 'Or Start Fresh With New Bankroll'
                : 'Starting Simulated Bankroll'}
            </p>
            <div
              className="grid grid-cols-3 gap-2.5"
              role="radiogroup"
              aria-label="Starting Simulated Bankroll"
            >
              {STARTING_BANKROLL_OPTIONS.map((amount) => {
                const isSelected = selectedBankroll === amount;
                return (
                  <button
                    key={amount}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => onSelectBankroll(amount)}
                    className={`h-12 rounded-md border font-mono text-base font-bold tabular-nums transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#F4D27A] ${
                      isSelected
                        ? 'border-[#E8C476] bg-[#163B2C] text-[#FAF4E8] shadow-[inset_0_0_0_1px_rgba(232,196,118,0.4)]'
                        : 'border-[#E8C476]/20 bg-[#101A16] text-[#B8B4A9] hover:border-[#E8C476]/50 hover:text-[#FAF4E8]'
                    }`}
                  >
                    {formatCurrency(amount)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Start CTA + How to Play Guide Trigger */}
          <div className="flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="h-13 rounded-md bg-[#D4A44B] px-9 text-base font-bold tracking-wider text-[#120D06] uppercase shadow-[0_6px_22px_rgba(212,164,75,0.32)] transition-transform duration-150 hover:bg-[#E4B861] active:scale-[0.98] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF4E8]"
            >
              {savedSessionInfo ? 'Start New Session' : 'Enter Table'}
            </button>
            <button
              type="button"
              onClick={onOpenGuide}
              className="h-13 rounded-md border border-[#E8C476]/35 bg-[#111D18] px-5 text-sm font-semibold text-[#F4E6C3] hover:border-[#F4D27A] hover:bg-[#172821] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#F4D27A]"
            >
              How to Play Guide
            </button>
          </div>
          <span className="mt-3 text-xs text-[#9C978C]">
            Free simulated chips · Auto-saved session across browser refreshes · Instant refills
          </span>
        </div>

        {/* Right Side: Open space for live rotating wheel centerpiece rendered by parent */}
        <div className="hidden lg:block lg:col-span-6" aria-hidden="true" />
      </div>

      {/* Single flat borderless inline control hint */}
      <div className="pt-6 text-center text-xs text-[#8E8B82] sm:text-left">
        Enter / Space Start &nbsp;·&nbsp; Click Place Bet &nbsp;·&nbsp; Right-Click Remove &nbsp;·&nbsp; 1–5 Chips &nbsp;·&nbsp; Space Spin &nbsp;·&nbsp; G Guide &nbsp;·&nbsp; P Rules
      </div>
    </div>
  );
};
