import React, { useMemo, useState } from 'react';
import { Flame, Snowflake, X } from 'lucide-react';
import { getColorLabel } from '../game/rouletteEngine';
import {
  NumberStat,
  SessionStatistics,
  StatsFilterMode,
  StatsSortMode,
  filterAndSortNumberStats,
} from '../game/statisticsEngine';
import { BankrollTrendSummary } from '../game/bankrollChartEngine';
import { BankrollChart } from './BankrollChart';

interface StatisticsModalProps {
  stats: SessionStatistics;
  bankrollTrend: BankrollTrendSummary;
  isSpinning: boolean;
  onQuickBet: (betId: string) => void;
  onClose: () => void;
}

const FILTER_TABS: Array<{ id: StatsFilterMode; label: string }> = [
  { id: 'all', label: 'All (37)' },
  { id: 'red', label: 'Red (18)' },
  { id: 'black', label: 'Black (18)' },
  { id: 'odd', label: 'Odd (18)' },
  { id: 'even', label: 'Even (18)' },
  { id: 'zero', label: 'Zero (1)' },
];

const SORT_TABS: Array<{ id: StatsSortMode; label: string }> = [
  { id: 'numeric', label: '0–36' },
  { id: 'frequency_desc', label: 'Most Hits' },
  { id: 'frequency_asc', label: 'Least Hits' },
  { id: 'wheel', label: 'Wheel Order' },
];

function getNumberSwatchClass(color: NumberStat['color']): string {
  if (color === 'green') return 'bg-[#077A52] text-[#FAF7F0]';
  if (color === 'red') return 'bg-[#B91C1C] text-[#FAF7F0]';
  return 'bg-[#18212C] text-[#FAF7F0] border border-white/15';
}

function formatDroughtLabel(spinsSinceSeen: number | null): string {
  if (spinsSinceSeen === null) return 'Never seen';
  if (spinsSinceSeen === 0) return 'Last spin';
  return `${spinsSinceSeen} ago`;
}

function formatDelta(delta: number, totalSpins: number): string {
  if (totalSpins === 0) return '0.0%';
  const sign = delta > 0.05 ? '+' : '';
  return `${sign}${delta.toFixed(1)}%`;
}

export const StatisticsModal: React.FC<StatisticsModalProps> = ({
  stats,
  bankrollTrend,
  isSpinning,
  onQuickBet,
  onClose,
}) => {
  const [filterMode, setFilterMode] = useState<StatsFilterMode>('all');
  const [sortMode, setSortMode] = useState<StatsSortMode>('numeric');

  const maxNumberCount = useMemo(() => {
    let max = 1;
    for (const item of stats.numbers) {
      if (item.count > max) max = item.count;
    }
    return max;
  }, [stats.numbers]);

  const displayedNumbers = useMemo(
    () => filterAndSortNumberStats(stats.numbers, filterMode, sortMode),
    [stats.numbers, filterMode, sortMode]
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="statistics-modal-title"
      id="roulette-stats-modal"
      data-testid="statistics-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-xl border border-[#D4A44B]/45 bg-[#0E1714] text-[#F4EFE6] shadow-[0_28px_70px_rgba(0,0,0,0.88)]">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E8C476]/15 px-5 py-4 sm:px-6">
          <div>
            <h2
              id="statistics-modal-title"
              className="font-display text-xl sm:text-2xl font-bold tracking-[0.06em] text-[#F4E6C3]"
            >
              Session Statistics Dashboard
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#9FB0A6] tabular-nums">
              <span>
                {stats.totalSpins} total {stats.totalSpins === 1 ? 'spin' : 'spins'} tracked
              </span>
              <span aria-hidden="true">·</span>
              <span>{stats.uniquePocketsHit} of 37 pockets hit</span>
              <span aria-hidden="true">·</span>
              <span>Expected 2.7% per number / 48.6% even-money</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Statistics Dashboard"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/15 bg-[#15221D] text-[#C8C0B2] hover:border-[#E8C476]/60 hover:text-[#FAF4E8] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F4D27A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Dashboard Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-6">
          {/* SECTION 1: Session Bankroll Balance & Performance Trend (Recharts) */}
          <BankrollChart summary={bankrollTrend} />

          {/* SECTION 2: Color (Red / Black / Zero) & Parity (Odd / Even) Session Ratios */}
          <section aria-label="Color and Parity Session Ratios">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Color Distribution Panel */}
              <div
                data-testid="stats-color-panel"
                className="rounded-lg border border-white/10 bg-[#121D19] p-4"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#F4E6C3]">
                    Color Ratio (Red / Black / Zero)
                  </h3>
                  <span className="text-[11px] text-[#96A79E] tabular-nums">
                    Expected 48.6% · 48.6% · 2.7%
                  </span>
                </div>

                {/* Proportional Multi-Segment Ratio Bar */}
                <div className="mt-3 flex h-3 w-full overflow-hidden rounded bg-[#0A100E] border border-white/10">
                  {stats.totalSpins === 0 ? (
                    <div className="h-full w-full bg-white/5" />
                  ) : (
                    <>
                      <div
                        style={{ width: `${stats.redPercent}%` }}
                        className="bg-[#B91C1C] transition-all duration-300"
                        title={`Red: ${stats.redCount} (${stats.redPercent.toFixed(1)}%)`}
                      />
                      <div
                        style={{ width: `${stats.greenPercent}%` }}
                        className="bg-[#077A52] transition-all duration-300"
                        title={`Zero: ${stats.greenCount} (${stats.greenPercent.toFixed(1)}%)`}
                      />
                      <div
                        style={{ width: `${stats.blackPercent}%` }}
                        className="bg-[#334155] transition-all duration-300"
                        title={`Black: ${stats.blackCount} (${stats.blackPercent.toFixed(1)}%)`}
                      />
                    </>
                  )}
                </div>

                {/* Detailed Color Breakdown Rows (Clickable to quick-bet Red, Zero, or Black) */}
                <div className="mt-3.5 grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={isSpinning}
                    onClick={() => onQuickBet('out_red')}
                    data-testid="stats-color-red"
                    aria-label={`Red: ${stats.redCount} hits, ${stats.redPercent.toFixed(1)} percent. Click to bet Red.`}
                    className="flex flex-col rounded border border-[#B91C1C]/40 bg-[#1C1212] p-2.5 text-left hover:border-[#F4D27A] transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#FCA5A5]">
                      <span>Red</span>
                      <span className="font-mono text-[#FAF4E8] tabular-nums">
                        {stats.redCount}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-base font-bold text-[#FAF4E8] tabular-nums">
                      {stats.redPercent.toFixed(1)}%
                    </div>
                    <div className="mt-0.5 font-mono text-[10.5px] text-[#A89F8F] tabular-nums">
                      {formatDelta(stats.redPercent - stats.expectedEvenMoneyPct, stats.totalSpins)} vs exp
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isSpinning}
                    onClick={() => onQuickBet('num_0')}
                    data-testid="stats-color-zero"
                    aria-label={`Zero Green: ${stats.greenCount} hits, ${stats.greenPercent.toFixed(1)} percent. Click to bet 0.`}
                    className="flex flex-col rounded border border-[#077A52]/45 bg-[#0D1F18] p-2.5 text-left hover:border-[#F4D27A] transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#6EE7B7]">
                      <span>Zero (0)</span>
                      <span className="font-mono text-[#FAF4E8] tabular-nums">
                        {stats.greenCount}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-base font-bold text-[#FAF4E8] tabular-nums">
                      {stats.greenPercent.toFixed(1)}%
                    </div>
                    <div className="mt-0.5 font-mono text-[10.5px] text-[#9FB0A6] tabular-nums">
                      {formatDelta(stats.greenPercent - stats.expectedPerNumberPct, stats.totalSpins)} vs exp
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isSpinning}
                    onClick={() => onQuickBet('out_black')}
                    data-testid="stats-color-black"
                    aria-label={`Black: ${stats.blackCount} hits, ${stats.blackPercent.toFixed(1)} percent. Click to bet Black.`}
                    className="flex flex-col rounded border border-white/15 bg-[#131A22] p-2.5 text-left hover:border-[#F4D27A] transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#CBD5E1]">
                      <span>Black</span>
                      <span className="font-mono text-[#FAF4E8] tabular-nums">
                        {stats.blackCount}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-base font-bold text-[#FAF4E8] tabular-nums">
                      {stats.blackPercent.toFixed(1)}%
                    </div>
                    <div className="mt-0.5 font-mono text-[10.5px] text-[#94A3B8] tabular-nums">
                      {formatDelta(stats.blackPercent - stats.expectedEvenMoneyPct, stats.totalSpins)} vs exp
                    </div>
                  </button>
                </div>
              </div>

              {/* Parity Distribution Panel (Odd / Even + Low / High Summary) */}
              <div
                data-testid="stats-parity-panel"
                className="rounded-lg border border-white/10 bg-[#121D19] p-4"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#F4E6C3]">
                    Parity Ratio (Odd / Even)
                  </h3>
                  <span className="text-[11px] text-[#96A79E] tabular-nums">
                    Excludes Zero (2.7% house pocket)
                  </span>
                </div>

                {/* Proportional Parity Ratio Bar */}
                <div className="mt-3 flex h-3 w-full overflow-hidden rounded bg-[#0A100E] border border-white/10">
                  {stats.totalSpins === 0 ? (
                    <div className="h-full w-full bg-white/5" />
                  ) : (
                    <>
                      <div
                        style={{ width: `${stats.oddPercent}%` }}
                        className="bg-[#D4A44B] transition-all duration-300"
                        title={`Odd: ${stats.oddCount} (${stats.oddPercent.toFixed(1)}%)`}
                      />
                      <div
                        style={{ width: `${stats.greenPercent}%` }}
                        className="bg-[#077A52] transition-all duration-300"
                        title={`Zero: ${stats.greenCount} (${stats.greenPercent.toFixed(1)}%)`}
                      />
                      <div
                        style={{ width: `${stats.evenPercent}%` }}
                        className="bg-[#38BDF8] transition-all duration-300"
                        title={`Even: ${stats.evenCount} (${stats.evenPercent.toFixed(1)}%)`}
                      />
                    </>
                  )}
                </div>

                {/* Detailed Odd / Even Breakdown Cards */}
                <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isSpinning}
                    onClick={() => onQuickBet('out_odd')}
                    data-testid="stats-parity-odd"
                    aria-label={`Odd: ${stats.oddCount} hits, ${stats.oddPercent.toFixed(1)} percent. Click to bet Odd.`}
                    className="flex flex-col rounded border border-[#D4A44B]/35 bg-[#1B170E] p-2.5 text-left hover:border-[#F4D27A] transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#F4D27A]">
                      <span>Odd Numbers</span>
                      <span className="font-mono text-[#FAF4E8] tabular-nums">
                        {stats.oddCount} {stats.oddCount === 1 ? 'hit' : 'hits'}
                      </span>
                    </div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="font-mono text-base font-bold text-[#FAF4E8] tabular-nums">
                        {stats.oddPercent.toFixed(1)}%
                      </span>
                      <span className="font-mono text-[10.5px] text-[#A89F8F] tabular-nums">
                        {formatDelta(stats.oddPercent - stats.expectedEvenMoneyPct, stats.totalSpins)} vs exp
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isSpinning}
                    onClick={() => onQuickBet('out_even')}
                    data-testid="stats-parity-even"
                    aria-label={`Even: ${stats.evenCount} hits, ${stats.evenPercent.toFixed(1)} percent. Click to bet Even.`}
                    className="flex flex-col rounded border border-[#38BDF8]/35 bg-[#0F1B22] p-2.5 text-left hover:border-[#7DD3FC] transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#7DD3FC]">
                      <span>Even Numbers</span>
                      <span className="font-mono text-[#FAF4E8] tabular-nums">
                        {stats.evenCount} {stats.evenCount === 1 ? 'hit' : 'hits'}
                      </span>
                    </div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="font-mono text-base font-bold text-[#FAF4E8] tabular-nums">
                        {stats.evenPercent.toFixed(1)}%
                      </span>
                      <span className="font-mono text-[10.5px] text-[#94A8B8] tabular-nums">
                        {formatDelta(stats.evenPercent - stats.expectedEvenMoneyPct, stats.totalSpins)} vs exp
                      </span>
                    </div>
                  </button>
                </div>

                {/* Compact Low (1-18) / High (19-36) Complement */}
                <div className="mt-2.5 flex items-center justify-between border-t border-white/8 pt-2 text-xs text-[#A3B3AA] tabular-nums">
                  <span>
                    Low (1–18): <strong className="font-mono text-[#FAF4E8]">{stats.lowCount}</strong> ({stats.lowPercent.toFixed(1)}%)
                  </span>
                  <span>
                    High (19–36): <strong className="font-mono text-[#FAF4E8]">{stats.highCount}</strong> ({stats.highPercent.toFixed(1)}%)
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 2: Hot (Top 5) & Cold (Bottom 5) Session Leaders */}
          <section aria-label="Hot and Cold Leaders" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Hot Numbers */}
            <div
              data-testid="hot-numbers-section"
              className="rounded-lg border border-white/10 bg-[#121D19] p-3.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4D27A]">
                  <Flame className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                  <span>Hot Numbers (Top 5)</span>
                </div>
                <span className="text-[11px] text-[#96A79E]">Click to wager</span>
              </div>

              {stats.hotNumbers.length === 0 ? (
                <p className="mt-3 text-xs text-[#8E9F96]">
                  Spin the wheel to populate hot numbers.
                </p>
              ) : (
                <div className="mt-2.5 grid grid-cols-5 gap-2">
                  {stats.hotNumbers.map((item) => (
                    <button
                      key={item.number}
                      type="button"
                      disabled={isSpinning}
                      onClick={() => onQuickBet(`num_${item.number}`)}
                      className="flex flex-col items-center rounded border border-[#F59E0B]/30 bg-[#1B1710] py-2 px-1 hover:border-[#F4D27A] transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded font-mono text-xs font-bold tabular-nums ${getNumberSwatchClass(
                          item.color
                        )}`}
                      >
                        {item.number}
                      </span>
                      <span className="mt-1 font-mono text-xs font-bold text-[#FDE68A] tabular-nums">
                        {item.count}x
                      </span>
                      <span className="font-mono text-[10px] text-[#A89F8F] tabular-nums">
                        {item.percentage.toFixed(1)}%
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Cold Numbers */}
            <div
              data-testid="cold-numbers-section"
              className="rounded-lg border border-white/10 bg-[#121D19] p-3.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7DD3FC]">
                  <Snowflake className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                  <span>Cold Numbers (Bottom 5)</span>
                </div>
                <span className="text-[11px] text-[#96A79E]">Longest drought</span>
              </div>

              {stats.coldNumbers.length === 0 ? (
                <p className="mt-3 text-xs text-[#8E9F96]">
                  Spin the wheel to track cold numbers.
                </p>
              ) : (
                <div className="mt-2.5 grid grid-cols-5 gap-2">
                  {stats.coldNumbers.map((item) => (
                    <button
                      key={item.number}
                      type="button"
                      disabled={isSpinning}
                      onClick={() => onQuickBet(`num_${item.number}`)}
                      className="flex flex-col items-center rounded border border-[#38BDF8]/25 bg-[#0F1B22] py-2 px-1 hover:border-[#7DD3FC] transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded font-mono text-xs font-bold tabular-nums ${getNumberSwatchClass(
                          item.color
                        )}`}
                      >
                        {item.number}
                      </span>
                      <span className="mt-1 font-mono text-xs font-bold text-[#BAE6FD] tabular-nums">
                        {item.count}x
                      </span>
                      <span className="font-mono text-[10px] text-[#8EA6B8] tabular-nums">
                        {item.percentage.toFixed(1)}%
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* SECTION 3: Individual Number Frequency Matrix (All 37 Pockets with Filter & Sort) */}
          <section
            aria-label="Individual Number Frequencies"
            className="border-t border-white/10 pt-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#F4E6C3]">
                  Individual Number Frequencies
                </h3>
                <p className="text-xs text-[#96A79E]">
                  Exact hit count, session share, and drought across all 37 European pockets
                </p>
              </div>

              {/* Sort Mode Selector */}
              <div
                role="group"
                aria-label="Sort Individual Numbers"
                className="inline-flex items-center gap-0.5 self-start rounded-md border border-white/12 bg-[#09100D] p-0.5"
              >
                {SORT_TABS.map((tab) => {
                  const active = sortMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSortMode(tab.id)}
                      className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#2C200E] text-[#F4D27A]'
                          : 'text-[#9FB0A6] hover:text-[#FAF4E8]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Filter Bar */}
            <div
              role="group"
              aria-label="Filter Numbers by Category"
              className="mt-3 flex flex-wrap items-center gap-1.5"
            >
              {FILTER_TABS.map((tab) => {
                const active = filterMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilterMode(tab.id)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-[#D4A44B] bg-[#261D0F] text-[#F4D27A]'
                        : 'border-white/10 bg-[#121D19] text-[#A8B8AF] hover:border-white/25 hover:text-[#FAF4E8]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Individual Number Frequency Cards Grid */}
            <div
              data-testid="all-numbers-stats-grid"
              className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
            >
              {displayedNumbers.map((item) => {
                const barWidthPct =
                  stats.totalSpins > 0 && item.count > 0
                    ? Math.max(8, (item.count / maxNumberCount) * 100)
                    : 0;
                const parityLabel =
                  item.parity === 'zero'
                    ? 'Zero'
                    : item.parity === 'even'
                    ? 'Even'
                    : 'Odd';

                return (
                  <button
                    key={item.number}
                    type="button"
                    disabled={isSpinning}
                    data-testid={`number-stat-card-${item.number}`}
                    onClick={() => onQuickBet(`num_${item.number}`)}
                    aria-label={`Number ${item.number} (${getColorLabel(item.color)}, ${parityLabel}): ${item.count} hits, ${item.percentage.toFixed(1)} percent. Click to place chip.`}
                    className={`group flex flex-col justify-between rounded-md border p-2.5 text-left transition-colors cursor-pointer disabled:cursor-not-allowed ${
                      item.count > 0
                        ? 'border-[#D4A44B]/35 bg-[#14211C] hover:border-[#F4D27A]'
                        : 'border-white/8 bg-[#0B1310] opacity-80 hover:opacity-100 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded font-mono text-xs font-bold tabular-nums ${getNumberSwatchClass(
                            item.color
                          )}`}
                        >
                          {item.number}
                        </span>
                        <span className="text-[11px] text-[#A8B8AF]">
                          {parityLabel}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#FAF4E8] tabular-nums">
                        {item.count} {item.count === 1 ? 'hit' : 'hits'}
                      </span>
                    </div>

                    {/* Relative Hit Frequency Bar */}
                    <div className="my-2 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          item.color === 'red'
                            ? 'bg-[#EF4444]'
                            : item.color === 'green'
                            ? 'bg-[#10B981]'
                            : 'bg-[#D4A44B]'
                        }`}
                        style={{ width: `${barWidthPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between font-mono text-[10.5px] tabular-nums">
                      <span className="font-semibold text-[#E8C476]">
                        {item.percentage.toFixed(1)}%
                      </span>
                      <span className="text-[#8E9F96]">
                        {formatDroughtLabel(item.spinsSinceSeen)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-white/10 bg-[#0A110E] px-5 py-3.5 sm:px-6 rounded-b-xl">
          <span className="text-xs text-[#96A79E]">
            Click any number, color, or parity card to place a chip on the felt.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-md bg-[#D4A44B] px-5 text-sm font-bold text-[#140E05] hover:bg-[#E4B861] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FAF4E8]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
