import React, { useMemo, useState } from 'react';
import { Flame, Snowflake, X } from 'lucide-react';
import { NumberStat, SessionStatistics } from '../game/statisticsEngine';

interface StatsPopoverProps {
  stats: SessionStatistics;
  isSpinning: boolean;
  onQuickBetNumber: (num: number) => void;
  onClose: () => void;
}

type SortMode = 'numeric' | 'frequency';

function getNumberSwatchClass(color: NumberStat['color']): string {
  if (color === 'green') return 'bg-[#077A52] text-[#FAF7F0]';
  if (color === 'red') return 'bg-[#B91C1C] text-[#FAF7F0]';
  return 'bg-[#17202B] text-[#FAF7F0] border border-white/15';
}

export const StatsPopover: React.FC<StatsPopoverProps> = ({
  stats,
  isSpinning,
  onQuickBetNumber,
  onClose,
}) => {
  const [sortMode, setSortMode] = useState<SortMode>('numeric');

  const orderedNumbers = useMemo(() => {
    if (sortMode === 'numeric') return stats.numbers;
    return [...stats.numbers].sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.number - b.number;
    });
  }, [stats.numbers, sortMode]);

  return (
    <div
      id="roulette-stats-panel"
      role="dialog"
      aria-label="Roulette Statistics Dashboard"
      data-testid="stats-popover"
      className="fixed left-3 right-3 top-[104px] z-40 rounded-lg border border-[#D4A44B]/45 bg-[#101815] p-4 text-[#F4EFE6] shadow-[0_20px_50px_rgba(0,0,0,0.85)] sm:absolute sm:left-0 sm:right-auto sm:top-full sm:mt-2 sm:w-[460px] sm:max-w-[calc(100vw-24px)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
        <div>
          <h2 className="font-display text-sm font-bold tracking-[0.1em] text-[#F4E6C3] uppercase">
            Number Statistics
          </h2>
          <p className="text-[11px] text-[#9A958A] tabular-nums">
            {stats.totalSpins === 0
              ? 'No spins recorded yet'
              : `${stats.totalSpins} total ${stats.totalSpins === 1 ? 'spin' : 'spins'} · Expected 2.7% per number`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Statistics Dashboard"
          className="inline-flex h-7 w-7 items-center justify-center rounded text-[#B8B4A9] hover:bg-white/10 hover:text-[#FAF4E8] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {stats.totalSpins === 0 ? (
        <div className="py-7 text-center">
          <p className="text-sm font-medium text-[#DCD7CD]">
            Spin the wheel to start tracking number frequencies.
          </p>
          <p className="mt-1 text-xs text-[#959086]">
            Appearance percentages for all 37 pockets plus Hot and Cold numbers will update automatically after each spin.
          </p>
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-3.5">
          {/* Hot & Cold Numbers Row */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Hot Numbers */}
            <div
              className="rounded-md border border-white/8 bg-[#15201C] p-2.5"
              data-testid="hot-numbers-section"
            >
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#F4D27A]">
                <Flame className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
                <span>Hot Numbers</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {stats.hotNumbers.map((item) => (
                  <button
                    key={item.number}
                    type="button"
                    disabled={isSpinning}
                    onClick={() => onQuickBetNumber(item.number)}
                    title={`Click to bet Straight ${item.number} (${item.count} hits · ${item.percentage.toFixed(1)}%)`}
                    className="flex flex-col items-center rounded border border-white/8 bg-[#0E1613] px-1.5 py-1 hover:border-[#E8C476]/60 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded font-mono text-xs font-bold tabular-nums ${getNumberSwatchClass(item.color)}`}
                    >
                      {item.number}
                    </span>
                    <span className="mt-0.5 font-mono text-[10px] tabular-nums text-[#E8C476]">
                      {item.percentage.toFixed(1)}%
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Cold Numbers */}
            <div
              className="rounded-md border border-white/8 bg-[#15201C] p-2.5"
              data-testid="cold-numbers-section"
            >
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#93C5FD]">
                <Snowflake className="h-3.5 w-3.5 text-[#60A5FA]" aria-hidden="true" />
                <span>Cold Numbers</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {stats.coldNumbers.map((item) => (
                  <button
                    key={item.number}
                    type="button"
                    disabled={isSpinning}
                    onClick={() => onQuickBetNumber(item.number)}
                    title={`Click to bet Straight ${item.number} (${item.count} hits · ${item.percentage.toFixed(1)}%)`}
                    className="flex flex-col items-center rounded border border-white/8 bg-[#0E1613] px-1.5 py-1 hover:border-[#93C5FD]/60 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded font-mono text-xs font-bold tabular-nums ${getNumberSwatchClass(item.color)}`}
                    >
                      {item.number}
                    </span>
                    <span className="mt-0.5 font-mono text-[10px] tabular-nums text-[#94A3B8]">
                      {item.percentage.toFixed(1)}%
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Color & Parity Distribution Bar */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px] font-medium tabular-nums text-[#C8C3B8]">
              <span>Red {stats.redPercent.toFixed(1)}%</span>
              <span>Zero {stats.greenPercent.toFixed(1)}%</span>
              <span>Black {stats.blackPercent.toFixed(1)}%</span>
            </div>
            <div className="flex h-2 w-full overflow-hidden rounded-sm bg-[#1A2420]">
              <div
                style={{ width: `${stats.redPercent}%` }}
                className="bg-[#B91C1C] transition-all duration-300"
              />
              <div
                style={{ width: `${stats.greenPercent}%` }}
                className="bg-[#077A52] transition-all duration-300"
              />
              <div
                style={{ width: `${stats.blackPercent}%` }}
                className="bg-[#334155] transition-all duration-300"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#9A958A] tabular-nums">
              <span>Even {stats.evenPercent.toFixed(1)}% · Odd {stats.oddPercent.toFixed(1)}%</span>
              <span>Click any number below to place chip</span>
            </div>
          </div>

          {/* All 37 Numbers Appearance Rate Grid */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D4A44B]">
                All 37 Pockets (% Appearance)
              </span>
              <div className="flex items-center gap-1 rounded bg-[#0A100E] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSortMode('numeric')}
                  className={`rounded px-2 py-0.5 font-medium cursor-pointer transition-colors ${
                    sortMode === 'numeric'
                      ? 'bg-[#1F352B] text-[#FAF4E8]'
                      : 'text-[#8F9A94] hover:text-[#FAF4E8]'
                  }`}
                >
                  0–36
                </button>
                <button
                  type="button"
                  onClick={() => setSortMode('frequency')}
                  className={`rounded px-2 py-0.5 font-medium cursor-pointer transition-colors ${
                    sortMode === 'frequency'
                      ? 'bg-[#1F352B] text-[#FAF4E8]'
                      : 'text-[#8F9A94] hover:text-[#FAF4E8]'
                  }`}
                >
                  Top %
                </button>
              </div>
            </div>

            <div
              className="grid max-h-[210px] grid-cols-6 gap-1 overflow-y-auto pr-1 sm:grid-cols-7"
              data-testid="all-numbers-stats-grid"
            >
              {orderedNumbers.map((item) => (
                <button
                  key={item.number}
                  type="button"
                  disabled={isSpinning}
                  onClick={() => onQuickBetNumber(item.number)}
                  title={`Number ${item.number}: ${item.count} ${item.count === 1 ? 'hit' : 'hits'} (${item.percentage.toFixed(1)}%)`}
                  className={`flex flex-col items-center rounded border px-1 py-1 text-center transition-colors cursor-pointer disabled:cursor-not-allowed ${
                    item.count > 0
                      ? 'border-[#D4A44B]/30 bg-[#15211C] hover:border-[#F4D27A]'
                      : 'border-white/6 bg-[#0C1310] opacity-65 hover:opacity-100 hover:border-white/25'
                  }`}
                >
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-[3px] font-mono text-[11px] font-bold tabular-nums ${getNumberSwatchClass(item.color)}`}
                  >
                    {item.number}
                  </span>
                  <span className="mt-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#E4DFD4]">
                    {item.percentage.toFixed(1)}%
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
