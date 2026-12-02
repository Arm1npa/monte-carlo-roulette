import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { formatCurrency, getColorLabel } from '../game/rouletteEngine';
import {
  BankrollDataPoint,
  BankrollTrendSummary,
} from '../game/bankrollChartEngine';

interface BankrollChartProps {
  summary: BankrollTrendSummary;
}

function formatSignedCurrency(amount: number): string {
  if (amount > 0) return `+${formatCurrency(amount)}`;
  if (amount < 0) return `-${formatCurrency(Math.abs(amount))}`;
  return '$0';
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: BankrollDataPoint }>;
}

const BankrollTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;

  const pocketSwatchClass =
    pt.color === 'green'
      ? 'bg-[#077A52] text-[#FAF7F0]'
      : pt.color === 'red'
      ? 'bg-[#B91C1C] text-[#FAF7F0]'
      : 'bg-[#18212C] text-[#FAF7F0] border border-white/20';

  return (
    <div
      data-testid="bankroll-chart-tooltip"
      className="min-w-[195px] rounded-lg border border-[#D4A44B]/55 bg-[#0A120F] p-3 text-xs text-[#F4EFE6] shadow-[0_12px_28px_rgba(0,0,0,0.85)]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-2">
        <span className="font-semibold text-[#F4E6C3]">{pt.title}</span>
        {pt.winningNumber !== null && pt.color !== null && (
          <span
            className={`inline-flex h-5 items-center gap-1 rounded px-1.5 font-mono text-[11px] font-bold tabular-nums ${pocketSwatchClass}`}
          >
            <span>{pt.winningNumber}</span>
            <span className="font-sans text-[10px] font-medium opacity-90">
              {getColorLabel(pt.color)}
            </span>
          </span>
        )}
      </div>

      <div className="mt-2 space-y-1.5 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-[#9FB0A6]">Balance</span>
          <span className="text-sm font-bold text-[#FAF4E8]">
            {formatCurrency(pt.balance)}
          </span>
        </div>

        {pt.eventType !== 'start' && (
          <div className="flex items-center justify-between gap-4">
            <span className="font-sans text-[#9FB0A6]">
              {pt.eventType === 'refill' ? 'Refill Added' : 'Spin Net'}
            </span>
            <span
              className={`font-semibold ${
                pt.netChange > 0
                  ? 'text-[#5CE1A4]'
                  : pt.netChange < 0
                  ? 'text-[#F87171]'
                  : 'text-[#D4A44B]'
              }`}
            >
              {formatSignedCurrency(pt.netChange)}
            </span>
          </div>
        )}

        {pt.eventType === 'spin' && (
          <div className="flex items-center justify-between gap-4 text-[11px] text-[#9FB0A6]">
            <span className="font-sans">Wager / Return</span>
            <span>
              {formatCurrency(pt.totalBet)} / {formatCurrency(pt.totalReturn)}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-1.5 text-[11px]">
          <span className="font-sans text-[#8E9F96]">vs Start</span>
          <span
            className={
              pt.deltaFromStart > 0
                ? 'text-[#5CE1A4]'
                : pt.deltaFromStart < 0
                ? 'text-[#F87171]'
                : 'text-[#A8B8AF]'
            }
          >
            {formatSignedCurrency(pt.deltaFromStart)}
          </span>
        </div>
      </div>
    </div>
  );
};

export const BankrollChart: React.FC<BankrollChartProps> = ({ summary }) => {
  const strokeColor =
    summary.trendTone === 'positive'
      ? '#34D399'
      : summary.trendTone === 'negative'
      ? '#F87171'
      : '#D4A44B';

  const gradientId = 'bankrollAreaGradient';

  const deltaColorClass =
    summary.netSessionDelta > 0
      ? 'text-[#5CE1A4]'
      : summary.netSessionDelta < 0
      ? 'text-[#F87171]'
      : 'text-[#F4D27A]';

  const bettingPnlColorClass =
    summary.netBettingProfit > 0
      ? 'text-[#5CE1A4]'
      : summary.netBettingProfit < 0
      ? 'text-[#F87171]'
      : 'text-[#FAF4E8]';

  return (
    <section
      aria-label="Session Bankroll Performance Trend"
      data-testid="bankroll-chart-section"
      data-points-count={summary.points.length}
      data-trend-tone={summary.trendTone}
      className="rounded-lg border border-white/10 bg-[#121D19] p-4"
    >
      {/* Section Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-[#F4E6C3]">
              Bankroll Balance & Performance Trend
            </h3>
            <span
              data-testid="bankroll-trend-delta"
              className={`inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums ${deltaColorClass}`}
            >
              {summary.trendTone === 'positive' ? (
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : summary.trendTone === 'negative' ? (
                <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {formatSignedCurrency(summary.netSessionDelta)} (
                {summary.netSessionDelta >= 0 ? '+' : ''}
                {summary.netSessionDeltaPct.toFixed(1)}%)
              </span>
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#96A79E]">
            Chronological balance progression from {formatCurrency(summary.startingBalance)} baseline across {summary.trackedSpins} {summary.trackedSpins === 1 ? 'spin' : 'spins'}
          </p>
        </div>

        {/* Legend items (unboxed clean metadata) */}
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-[#9FB0A6] tabular-nums">
          <span>
            Start <strong className="font-mono text-[#F4D27A]">{formatCurrency(summary.startingBalance)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Win Rate <strong className="font-mono text-[#FAF4E8]">{summary.winRatePct.toFixed(0)}%</strong> ({summary.winningSpins}W / {summary.losingSpins}L)
          </span>
        </div>
      </div>

      {/* 4-Column Session Bankroll KPI Strip */}
      <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded border border-white/8 bg-[#0C1411] px-3 py-2">
          <div className="text-[11px] text-[#8E9F96]">Current Bankroll</div>
          <div
            data-testid="chart-current-balance"
            className="mt-0.5 font-mono text-base font-bold text-[#F4D27A] tabular-nums"
          >
            {formatCurrency(summary.currentBalance)}
          </div>
        </div>

        <div className="rounded border border-white/8 bg-[#0C1411] px-3 py-2">
          <div className="text-[11px] text-[#8E9F96]">Net Table P&amp;L</div>
          <div
            data-testid="chart-net-profit"
            className={`mt-0.5 font-mono text-base font-bold tabular-nums ${bettingPnlColorClass}`}
          >
            {formatSignedCurrency(summary.netBettingProfit)}
          </div>
        </div>

        <div className="rounded border border-white/8 bg-[#0C1411] px-3 py-2">
          <div className="text-[11px] text-[#8E9F96]">Session Peak</div>
          <div
            data-testid="chart-peak-balance"
            className="mt-0.5 font-mono text-base font-bold text-[#5CE1A4] tabular-nums"
          >
            {formatCurrency(summary.peakBalance)}
          </div>
        </div>

        <div className="rounded border border-white/8 bg-[#0C1411] px-3 py-2">
          <div className="text-[11px] text-[#8E9F96]">Session Low</div>
          <div
            data-testid="chart-low-balance"
            className="mt-0.5 font-mono text-base font-bold text-[#E6DEC8] tabular-nums"
          >
            {formatCurrency(summary.lowestBalance)}
          </div>
        </div>
      </div>

      {/* Recharts AreaChart Viewport */}
      <div
        data-testid="bankroll-recharts-container"
        className="mt-3.5 h-[220px] w-full rounded border border-white/8 bg-[#0A110E] px-2 pt-3 pb-1"
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={260} minHeight={190}>
          <AreaChart
            data={summary.points}
            margin={{ top: 8, right: 16, left: 6, bottom: 4 }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={strokeColor} stopOpacity={0.34} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0.02} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255, 255, 255, 0.07)"
              vertical={false}
            />

            <XAxis
              dataKey="label"
              stroke="#8FA398"
              tick={{ fill: '#9FB0A6', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              tickLine={{ stroke: 'rgba(255, 255, 255, 0.12)' }}
              axisLine={{ stroke: 'rgba(255, 255, 255, 0.15)' }}
              minTickGap={14}
            />

            <YAxis
              domain={summary.yDomain}
              tickFormatter={(val: number) => formatCurrency(val)}
              stroke="#8FA398"
              tick={{ fill: '#9FB0A6', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              tickLine={{ stroke: 'rgba(255, 255, 255, 0.12)' }}
              axisLine={{ stroke: 'rgba(255, 255, 255, 0.15)' }}
              width={64}
            />

            <Tooltip
              content={<BankrollTooltip />}
              cursor={{
                stroke: 'rgba(244, 210, 122, 0.4)',
                strokeWidth: 1,
                strokeDasharray: '3 3',
              }}
            />

            <ReferenceLine
              y={summary.startingBalance}
              stroke="#D4A44B"
              strokeDasharray="4 4"
              strokeOpacity={0.7}
            />

            <Area
              type="monotone"
              dataKey="balance"
              stroke={strokeColor}
              strokeWidth={2.25}
              fill={`url(#${gradientId})`}
              isAnimationActive={false}
              dot={{
                r: 3.5,
                fill: '#0A110E',
                stroke: strokeColor,
                strokeWidth: 2,
              }}
              activeDot={{
                r: 5.5,
                fill: '#F4D27A',
                stroke: '#0A110E',
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {summary.trackedSpins === 0 && (
        <p className="mt-2 text-xs text-[#8E9F96]">
          Baseline plotted at {formatCurrency(summary.startingBalance)}. Spin the wheel to track your live bankroll progression curve.
        </p>
      )}
    </section>
  );
};
