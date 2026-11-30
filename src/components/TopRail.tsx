import React from 'react';
import {
  VolumeX,
  Zap,
  BookOpen,
  Plus,
  BarChart3,
  SlidersHorizontal,
  PanelLeftOpen,
  HelpCircle,
} from 'lucide-react';
import { SpinRecord, formatCurrency, getColorLabel } from '../game/rouletteEngine';

interface TopRailProps {
  balance: number;
  currentBet: number;
  lastWin: number;
  history: SpinRecord[];
  statsOpen: boolean;
  insightsOpen: boolean;
  guideOpen: boolean;
  settingsOpen: boolean;
  allAudioMuted: boolean;
  fastMode: boolean;
  isSpinning: boolean;
  onToggleStats: () => void;
  onToggleInsights: () => void;
  onToggleGuide: () => void;
  onRefill: () => void;
  onToggleFast: () => void;
  onOpenSettings: () => void;
  onOpenPause: () => void;
}

export const TopRail: React.FC<TopRailProps> = ({
  balance,
  currentBet,
  lastWin,
  history,
  statsOpen,
  insightsOpen,
  guideOpen,
  settingsOpen,
  allAudioMuted,
  fastMode,
  isSpinning,
  onToggleStats,
  onToggleInsights,
  onToggleGuide,
  onRefill,
  onToggleFast,
  onOpenSettings,
  onOpenPause,
}) => {
  return (
    <div className="walnut-rail relative z-30 w-full border-b border-[#D4A44B]/30 px-3 py-2.5 sm:px-6">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-5 gap-y-2">
        {/* Table Title + Recent Numbers Marquee + Insights, Detailed Statistics & Guide Triggers */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <svg width="24" height="24" viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="28" fill="#120904" stroke="#D4A44B" strokeWidth="3" />
              <path
                d="M32 14 L35.5 28.5 L50 32 L35.5 35.5 L32 50 L28.5 35.5 L14 32 L28.5 28.5 Z"
                fill="#D4A44B"
              />
            </svg>
            <span className="font-display text-base font-bold tracking-[0.12em] text-[#F4E6C3] whitespace-nowrap">
              MONTE CARLO
            </span>
          </div>

          {/* History Strip + Spin Insights Drawer, Statistics Modal & How to Play Guide Triggers */}
          <div className="relative flex items-center gap-2 border-l border-[#E8C476]/20 pl-3 sm:pl-4">
            <button
              type="button"
              aria-expanded={insightsOpen}
              aria-controls="spin-insights-drawer"
              aria-label="Toggle Spin Insights"
              title="Spin Insights Drawer [I]"
              onClick={onToggleInsights}
              className={`inline-flex h-8 items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F4D27A] ${
                insightsOpen
                  ? 'border-[#F4D27A] bg-[#3B2A10] text-[#F4D27A]'
                  : 'border-[#E8C476]/30 bg-[#170F08] text-[#E6DEC8] hover:border-[#E8C476]/70 hover:text-[#FAF4E8]'
              }`}
            >
              <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Insights</span>
            </button>

            <button
              type="button"
              aria-expanded={statsOpen}
              aria-controls="roulette-stats-modal"
              aria-label="Open Statistics Dashboard"
              title="Detailed Session Statistics"
              onClick={onToggleStats}
              className={`inline-flex h-8 items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F4D27A] ${
                statsOpen
                  ? 'border-[#F4D27A] bg-[#3B2A10] text-[#F4D27A]'
                  : 'border-[#E8C476]/30 bg-[#170F08] text-[#E6DEC8] hover:border-[#E8C476]/70 hover:text-[#FAF4E8]'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Stats</span>
            </button>

            <button
              type="button"
              aria-expanded={guideOpen}
              aria-controls="roulette-guide-modal"
              aria-label="Open How to Play Guide"
              title="How to Play Roulette Guide [G]"
              onClick={onToggleGuide}
              className={`inline-flex h-8 items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F4D27A] ${
                guideOpen
                  ? 'border-[#F4D27A] bg-[#3B2A10] text-[#F4D27A]'
                  : 'border-[#E8C476]/30 bg-[#170F08] text-[#E6DEC8] hover:border-[#E8C476]/70 hover:text-[#FAF4E8]'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>How to Play</span>
            </button>

            {/* Desktop Electronic History Board */}
            <div
              className="hidden md:flex items-center gap-1.5"
              aria-label="Recent winning numbers"
              data-testid="spin-history-strip"
            >
              {history.length === 0 ? (
                <span className="text-xs text-[#9C968A]">Recent spins appear here</span>
              ) : (
                history.slice(0, 10).map((rec, idx) => (
                  <span
                    key={rec.id}
                    title={`Spin #${rec.id}: ${rec.winningNumber} (${getColorLabel(rec.color)})`}
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-[4px] font-mono text-xs font-bold tabular-nums text-[#FAF7F0] ${
                      rec.color === 'green'
                        ? 'bg-[#077A52]'
                        : rec.color === 'red'
                        ? 'bg-[#B91C1C]'
                        : 'bg-[#161E28] border border-white/15'
                    } ${
                      idx === 0
                        ? 'ring-2 ring-[#F4D27A] ring-offset-1 ring-offset-[#1C1008]'
                        : 'opacity-85'
                    }`}
                  >
                    {rec.winningNumber}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Live Bankroll Metrics + Compact Utility Actions */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
          <div className="flex items-center gap-4 sm:gap-6">
            <div>
              <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#A89F8F]">
                Bankroll
              </div>
              <div
                data-testid="balance-value"
                className="font-mono text-lg sm:text-xl font-bold tabular-nums text-[#F4D27A] leading-tight"
              >
                {formatCurrency(balance)}
              </div>
            </div>

            <div className="border-l border-white/10 pl-4">
              <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#A89F8F]">
                Wager
              </div>
              <div
                data-testid="bet-value"
                className="font-mono text-lg sm:text-xl font-bold tabular-nums text-[#FAF4E8] leading-tight"
              >
                {formatCurrency(currentBet)}
              </div>
            </div>

            {lastWin > 0 && (
              <div className="hidden sm:block border-l border-white/10 pl-4">
                <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#A89F8F]">
                  Last Win
                </div>
                <div
                  data-testid="last-win-value"
                  className="font-mono text-lg font-bold tabular-nums text-[#5CE1A4] leading-tight"
                >
                  {formatCurrency(lastWin)}
                </div>
              </div>
            )}
          </div>

          {/* Utility Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isSpinning}
              onClick={(e) => {
                e.currentTarget.blur();
                onRefill();
              }}
              aria-label="Add $1,000 simulated funds"
              className="inline-flex h-9 items-center gap-1 rounded-md border border-[#D4A44B]/45 bg-[#2A1B0E] px-2.5 text-xs font-semibold text-[#F4D27A] hover:bg-[#3A2614] hover:border-[#F4D27A] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#F4D27A]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>$1,000</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-pressed={fastMode}
              aria-label={fastMode ? 'Disable Fast Spin' : 'Enable Fast Spin'}
              title="Toggle Fast Spin [F]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleFast();
              }}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                fastMode
                  ? 'border-[#E8C476] bg-[#3B2A10] text-[#F4D27A]'
                  : 'border-white/15 bg-[#160F09] text-[#B8B0A0] hover:border-white/30 hover:text-[#FAF4E8]'
              }`}
            >
              <Zap className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-expanded={settingsOpen}
              aria-label="Open Audio Settings"
              title="Audio Settings [S]"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSettings();
              }}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                settingsOpen
                  ? 'border-[#E8C476] bg-[#3B2A10] text-[#F4D27A]'
                  : 'border-white/15 bg-[#160F09] text-[#B8B0A0] hover:border-white/30 hover:text-[#FAF4E8]'
              }`}
            >
              {allAudioMuted ? (
                <VolumeX className="h-4 w-4 text-[#F87171]" aria-hidden="true" />
              ) : (
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Open Rules and Payouts"
              title="Rules & Session [P]"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenPause();
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/15 bg-[#160F09] text-[#B8B0A0] hover:border-white/30 hover:text-[#FAF4E8] transition-colors cursor-pointer"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
