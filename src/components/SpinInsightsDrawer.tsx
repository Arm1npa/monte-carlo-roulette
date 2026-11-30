import React, { useMemo, useState } from 'react';
import * as d3 from 'd3';
import { Flame, Snowflake, X } from 'lucide-react';
import { getColorLabel } from '../game/rouletteEngine';
import {
  InsightSortMode,
  SpinInsightBarItem,
  computeSpinInsights,
  sortInsightItems,
} from '../game/spinInsightsEngine';

interface SpinInsightsDrawerProps {
  isOpen: boolean;
  allSpinNumbers: readonly number[];
  isSpinning: boolean;
  onQuickBetNumber: (num: number) => void;
  onHoverNumber?: (num: number | null) => void;
  onClose: () => void;
}

const CHART_WIDTH = 492;
const CHART_HEIGHT = 248;
const MARGIN = { top: 26, right: 12, bottom: 32, left: 32 };

const SORT_OPTIONS: Array<{ id: InsightSortMode; label: string }> = [
  { id: 'numeric', label: '0–36' },
  { id: 'frequency', label: 'By Hits' },
  { id: 'wheel', label: 'Wheel' },
];

function getPocketSwatchClass(color: SpinInsightBarItem['color']): string {
  if (color === 'green') return 'bg-[#077A52] text-[#FAF7F0]';
  if (color === 'red') return 'bg-[#B91C1C] text-[#FAF7F0]';
  return 'bg-[#18212C] text-[#FAF7F0] border border-white/15';
}

function getBarFill(item: SpinInsightBarItem, isFocused: boolean): string {
  if (item.tier === 'hot') {
    return isFocused ? '#FBBF24' : '#F59E0B';
  }
  if (item.tier === 'cold') {
    return isFocused ? '#7DD3FC' : '#38BDF8';
  }
  if (item.count === 0) {
    return isFocused ? 'rgba(244, 210, 122, 0.45)' : 'rgba(255, 255, 255, 0.14)';
  }
  if (item.color === 'red') return isFocused ? '#EF4444' : '#B91C1C';
  if (item.color === 'green') return isFocused ? '#10B981' : '#059669';
  return isFocused ? '#94A3B8' : '#475569';
}

function formatDrought(spinsSinceSeen: number | null): string {
  if (spinsSinceSeen === null) return 'Never hit';
  if (spinsSinceSeen === 0) return 'Last spin';
  return `${spinsSinceSeen} spin${spinsSinceSeen === 1 ? '' : 's'} ago`;
}

export const SpinInsightsDrawer: React.FC<SpinInsightsDrawerProps> = ({
  isOpen,
  allSpinNumbers,
  isSpinning,
  onQuickBetNumber,
  onHoverNumber,
  onClose,
}) => {
  const [sortMode, setSortMode] = useState<InsightSortMode>('numeric');
  const [hoveredNum, setHoveredNum] = useState<number | null>(null);

  const insights = useMemo(
    () => computeSpinInsights(allSpinNumbers),
    [allSpinNumbers]
  );

  const sortedItems = useMemo(
    () => sortInsightItems(insights.items, sortMode),
    [insights.items, sortMode]
  );

  const hoveredItem = useMemo(
    () => (hoveredNum !== null ? insights.items[hoveredNum] ?? null : null),
    [hoveredNum, insights.items]
  );

  // D3 scales for the 37-pocket distribution bar chart
  const chartGeometry = useMemo(() => {
    const innerBottom = CHART_HEIGHT - MARGIN.bottom;
    const yDomainMax = Math.max(3, d3.max(sortedItems, (d) => d.count) ?? 0);

    const xScale = d3
      .scaleBand<string>()
      .domain(sortedItems.map((d) => String(d.number)))
      .range([MARGIN.left, CHART_WIDTH - MARGIN.right])
      .paddingInner(0.22)
      .paddingOuter(0.08);

    const yScale = d3
      .scaleLinear()
      .domain([0, yDomainMax])
      .nice(4)
      .range([innerBottom, MARGIN.top]);

    const rawTicks = yScale.ticks(Math.min(5, yDomainMax));
    const yTicks = Array.from(new Set(rawTicks.filter((t) => Number.isInteger(t))));
    if (!yTicks.includes(0)) yTicks.unshift(0);

    return {
      xScale,
      yScale,
      yTicks,
      innerBottom,
      bandwidth: xScale.bandwidth(),
    };
  }, [sortedItems]);

  if (!isOpen) return null;

  const handleEnterNumber = (num: number) => {
    setHoveredNum(num);
    onHoverNumber?.(num);
  };

  const handleLeaveNumber = () => {
    setHoveredNum(null);
    onHoverNumber?.(null);
  };

  const handleQuickBet = (num: number) => {
    if (isSpinning) return;
    onQuickBetNumber(num);
  };

  const expectedY =
    insights.totalSpins > 0
      ? chartGeometry.yScale(insights.expectedCount)
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label="Spin Insights"
      id="spin-insights-drawer"
      data-testid="spin-insights-drawer"
    >
      {/* Clickable backdrop scrim (no heavy blur over wheel canvas) */}
      <div
        aria-hidden="true"
        onClick={() => {
          handleLeaveNumber();
          onClose();
        }}
        className="fixed inset-0 bg-black/55 animate-fade-in"
      />

      {/* Left Slide-Out Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-[540px] flex-col border-r border-[#D4A44B]/35 bg-[#0D1613] text-[#F4EFE6] shadow-[16px_0_48px_rgba(0,0,0,0.78)] animate-drawer-slide-left">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold tracking-[0.06em] text-[#F4E6C3]">
              Spin Insights
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#9FB0A6] tabular-nums">
              <span>
                {insights.totalSpins} spin{insights.totalSpins === 1 ? '' : 's'} recorded
              </span>
              <span aria-hidden="true">·</span>
              <span>{insights.uniqueHitCount}/37 pockets hit</span>
              {insights.totalSpins > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Avg {insights.expectedCount.toFixed(2)}/pocket</span>
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            aria-label="Close Spin Insights"
            onClick={() => {
              handleLeaveNumber();
              onClose();
            }}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/15 bg-[#15211D] text-[#C8C0B2] hover:border-[#E8C476]/60 hover:text-[#FAF4E8] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F4D27A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Insights Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* SECTION 1: Hot (Top 3) vs Cold (Bottom 3) Spotlight */}
          <section aria-label="Hot and Cold Numbers">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Hot Top 3 */}
              <div
                data-testid="insights-hot-list"
                className="rounded-lg border border-[#F59E0B]/30 bg-[#1B1710] p-3.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FBBF24]">
                    <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Hot · Top 3</span>
                  </div>
                  <span className="text-[11px] text-[#A89F8F]">Most frequent</span>
                </div>

                {insights.hotTop3.length === 0 ? (
                  <p className="mt-3 text-xs text-[#8D9C93]">
                    Complete a spin to identify hot pockets.
                  </p>
                ) : (
                  <div className="mt-2.5 divide-y divide-white/8">
                    {insights.hotTop3.map((item) => {
                      const isFocused = hoveredNum === item.number;
                      return (
                        <button
                          key={item.number}
                          type="button"
                          disabled={isSpinning}
                          data-testid={`hot-rank-${item.hotRank}`}
                          onMouseEnter={() => handleEnterNumber(item.number)}
                          onMouseLeave={handleLeaveNumber}
                          onFocus={() => handleEnterNumber(item.number)}
                          onBlur={handleLeaveNumber}
                          onClick={() => handleQuickBet(item.number)}
                          aria-label={`Hot rank ${item.hotRank}: number ${item.number}, ${item.count} hits, ${item.percentage.toFixed(1)} percent. Click to bet.`}
                          className={`flex w-full items-center justify-between gap-2 py-2 px-1.5 -mx-1.5 rounded transition-colors cursor-pointer disabled:cursor-not-allowed ${
                            isFocused ? 'bg-[#F59E0B]/15' : 'hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-4 font-mono text-[11px] font-bold text-[#FBBF24] tabular-nums">
                              #{item.hotRank}
                            </span>
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded font-mono text-xs font-bold tabular-nums ${getPocketSwatchClass(
                                item.color
                              )}`}
                            >
                              {item.number}
                            </span>
                            <span className="text-xs text-[#CFC7B9]">
                              {getColorLabel(item.color)}
                            </span>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <div className="text-xs font-bold text-[#FDE68A]">
                              {item.count} hit{item.count === 1 ? '' : 's'}
                            </div>
                            <div className="text-[10.5px] text-[#A89F8F]">
                              {item.percentage.toFixed(1)}%
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Cold Bottom 3 */}
              <div
                data-testid="insights-cold-list"
                className="rounded-lg border border-[#38BDF8]/30 bg-[#0F1B22] p-3.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7DD3FC]">
                    <Snowflake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Cold · Bottom 3</span>
                  </div>
                  <span className="text-[11px] text-[#94A8B8]">Longest drought</span>
                </div>

                {insights.coldBottom3.length === 0 ? (
                  <p className="mt-3 text-xs text-[#8D9C93]">
                    Complete a spin to track cold pockets.
                  </p>
                ) : (
                  <div className="mt-2.5 divide-y divide-white/8">
                    {insights.coldBottom3.map((item) => {
                      const isFocused = hoveredNum === item.number;
                      return (
                        <button
                          key={item.number}
                          type="button"
                          disabled={isSpinning}
                          data-testid={`cold-rank-${item.coldRank}`}
                          onMouseEnter={() => handleEnterNumber(item.number)}
                          onMouseLeave={handleLeaveNumber}
                          onFocus={() => handleEnterNumber(item.number)}
                          onBlur={handleLeaveNumber}
                          onClick={() => handleQuickBet(item.number)}
                          aria-label={`Cold rank ${item.coldRank}: number ${item.number}, ${item.count} hits, ${formatDrought(item.spinsSinceSeen)}. Click to bet.`}
                          className={`flex w-full items-center justify-between gap-2 py-2 px-1.5 -mx-1.5 rounded transition-colors cursor-pointer disabled:cursor-not-allowed ${
                            isFocused ? 'bg-[#38BDF8]/15' : 'hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-4 font-mono text-[11px] font-bold text-[#7DD3FC] tabular-nums">
                              #{item.coldRank}
                            </span>
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded font-mono text-xs font-bold tabular-nums ${getPocketSwatchClass(
                                item.color
                              )}`}
                            >
                              {item.number}
                            </span>
                            <span className="text-xs text-[#C6D5E0]">
                              {getColorLabel(item.color)}
                            </span>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <div className="text-xs font-bold text-[#BAE6FD]">
                              {item.count} hit{item.count === 1 ? '' : 's'}
                            </div>
                            <div className="text-[10.5px] text-[#8EA6B8]">
                              {formatDrought(item.spinsSinceSeen)}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* SECTION 2: D3 Winning Number Distribution Bar Chart */}
          <section
            aria-label="Winning Number Distribution Bar Chart"
            className="border-t border-white/10 pt-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#F4E6C3]">
                  Winning Number Distribution
                </h3>
                <p className="text-[11.5px] text-[#9FB0A6]">
                  Full session frequency across all 37 pockets
                </p>
              </div>

              {/* Sort Mode Segmented Control */}
              <div
                role="group"
                aria-label="Chart Sort Order"
                className="inline-flex items-center gap-0.5 rounded-md border border-white/12 bg-[#09100D] p-0.5"
              >
                {SORT_OPTIONS.map((opt) => {
                  const active = sortMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSortMode(opt.id)}
                      className={`rounded px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F4D27A] ${
                        active
                          ? 'bg-[#2C200E] text-[#F4D27A]'
                          : 'text-[#9FB0A6] hover:text-[#FAF4E8]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Hover / Focus Telemetry Readout */}
            <div
              data-testid="insights-chart-readout"
              className="mt-2.5 flex min-h-[28px] items-center justify-between gap-2 border-b border-white/8 pb-2 text-xs tabular-nums"
            >
              {hoveredItem ? (
                <>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded font-mono text-[11px] font-bold ${getPocketSwatchClass(
                        hoveredItem.color
                      )}`}
                    >
                      {hoveredItem.number}
                    </span>
                    <span className="font-semibold text-[#FAF4E8]">
                      {getColorLabel(hoveredItem.color)}
                    </span>
                    {hoveredItem.hotRank && (
                      <span className="font-semibold text-[#FBBF24]">
                        · Hot #{hoveredItem.hotRank}
                      </span>
                    )}
                    {hoveredItem.coldRank && (
                      <span className="font-semibold text-[#7DD3FC]">
                        · Cold #{hoveredItem.coldRank}
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-[#D8D2C5]">
                    {hoveredItem.count} hit{hoveredItem.count === 1 ? '' : 's'} (
                    {hoveredItem.percentage.toFixed(1)}%) ·{' '}
                    {formatDrought(hoveredItem.spinsSinceSeen)}
                  </div>
                </>
              ) : (
                <span className="text-[#96A79E]">
                  {insights.totalSpins === 0
                    ? 'Spin the wheel to populate live frequency bars.'
                    : 'Hover any bar for exact frequency · Click a bar to bet that number.'}
                </span>
              )}
            </div>

            {/* D3-Scaled SVG Bar Chart */}
            <div className="mt-2.5 rounded-lg border border-white/10 bg-[#09110E] p-2">
              <svg
                viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
                role="img"
                aria-label={`Bar chart showing winning number frequencies across ${insights.totalSpins} spins`}
                data-testid="spin-insights-barchart"
                className="h-auto w-full select-none overflow-visible"
              >
                {/* Horizontal Y-Axis Gridlines & Integer Labels */}
                {chartGeometry.yTicks.map((tick) => {
                  const y = chartGeometry.yScale(tick);
                  return (
                    <g key={`y-tick-${tick}`}>
                      <line
                        x1={MARGIN.left}
                        x2={CHART_WIDTH - MARGIN.right}
                        y1={y}
                        y2={y}
                        stroke={tick === 0 ? 'rgba(232, 196, 118, 0.32)' : 'rgba(255, 255, 255, 0.08)'}
                        strokeWidth={tick === 0 ? 1 : 0.75}
                      />
                      <text
                        x={MARGIN.left - 7}
                        y={y + 3.5}
                        textAnchor="end"
                        fill="#8E9F96"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}

                {/* Expected Uniform Average Reference Line */}
                {expectedY !== null && (
                  <line
                    x1={MARGIN.left}
                    x2={CHART_WIDTH - MARGIN.right}
                    y1={expectedY}
                    y2={expectedY}
                    stroke="#D4A44B"
                    strokeOpacity={0.65}
                    strokeWidth={1}
                    strokeDasharray="3 3"
                  />
                )}

                {/* 37 Pocket Bars */}
                {sortedItems.map((item, idx) => {
                  const x = chartGeometry.xScale(String(item.number)) ?? MARGIN.left;
                  const bw = chartGeometry.bandwidth;
                  const isFocused = hoveredNum === item.number;
                  const barTop =
                    item.count > 0
                      ? chartGeometry.yScale(item.count)
                      : item.tier === 'cold'
                      ? chartGeometry.innerBottom - 5
                      : chartGeometry.innerBottom - 2;
                  const barHeight = Math.max(2, chartGeometry.innerBottom - barTop);
                  const fill = getBarFill(item, isFocused);

                  // Show crisp non-colliding X-axis ticks: every 2nd bar (plus hovered bar)
                  const showTickLabel = idx % 2 === 0 || isFocused;

                  return (
                    <g
                      key={item.number}
                      role="button"
                      tabIndex={0}
                      data-testid={`chart-bar-${item.number}`}
                      data-tier={item.tier}
                      aria-label={`Number ${item.number}: ${item.count} hits${
                        item.hotRank
                          ? `, Hot rank ${item.hotRank}`
                          : item.coldRank
                          ? `, Cold rank ${item.coldRank}`
                          : ''
                      }`}
                      onMouseEnter={() => handleEnterNumber(item.number)}
                      onMouseLeave={handleLeaveNumber}
                      onFocus={() => handleEnterNumber(item.number)}
                      onBlur={handleLeaveNumber}
                      onClick={() => handleQuickBet(item.number)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleQuickBet(item.number);
                        }
                      }}
                      className="cursor-pointer outline-none"
                    >
                      {/* Full-height hover hit zone for comfortable targeting */}
                      <rect
                        x={x - 1}
                        y={MARGIN.top}
                        width={bw + 2}
                        height={chartGeometry.innerBottom - MARGIN.top + 20}
                        fill={isFocused ? 'rgba(244, 210, 122, 0.08)' : 'transparent'}
                      />

                      {/* Highlight halo behind Hot Top 3 and Cold Bottom 3 columns */}
                      {item.tier === 'hot' && (
                        <rect
                          x={x - 1}
                          y={barTop - 1}
                          width={bw + 2}
                          height={barHeight + 1}
                          rx={2}
                          fill="none"
                          stroke="#FDE68A"
                          strokeOpacity={isFocused ? 0.95 : 0.55}
                          strokeWidth={1}
                        />
                      )}
                      {item.tier === 'cold' && (
                        <rect
                          x={x - 1}
                          y={barTop - 1}
                          width={bw + 2}
                          height={barHeight + 1}
                          rx={2}
                          fill="none"
                          stroke="#7DD3FC"
                          strokeOpacity={isFocused ? 0.95 : 0.6}
                          strokeWidth={1}
                        />
                      )}

                      {/* Primary Frequency Bar */}
                      <rect
                        x={x}
                        y={barTop}
                        width={bw}
                        height={barHeight}
                        rx={1.5}
                        fill={fill}
                      />

                      {/* Non-hue rank cap markers above Hot Top 3 & Cold Bottom 3 bars */}
                      {item.hotRank && (
                        <text
                          x={x + bw / 2}
                          y={Math.max(12, barTop - 5)}
                          textAnchor="middle"
                          fill="#FDE68A"
                          fontSize="7.5"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          H{item.hotRank}
                        </text>
                      )}
                      {item.coldRank && (
                        <text
                          x={x + bw / 2}
                          y={barTop - 5}
                          textAnchor="middle"
                          fill="#7DD3FC"
                          fontSize="7.5"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          C{item.coldRank}
                        </text>
                      )}

                      {/* X-Axis Number Tick */}
                      {showTickLabel && (
                        <text
                          x={x + bw / 2}
                          y={chartGeometry.innerBottom + 15}
                          textAnchor="middle"
                          fill={
                            isFocused
                              ? '#FAF4E8'
                              : item.tier === 'hot'
                              ? '#FBBF24'
                              : item.tier === 'cold'
                              ? '#7DD3FC'
                              : '#8A9B92'
                          }
                          fontSize="8.5"
                          fontWeight={isFocused || item.tier !== 'neutral' ? '700' : '500'}
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {item.number}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Clean Unboxed Legend */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9FB0A6]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#F59E0B] ring-1 ring-[#FDE68A]/70" />
                  <span className="text-[#FDE68A]">Hot (Top 3 · H1–H3)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#38BDF8] ring-1 ring-[#7DD3FC]/70" />
                  <span className="text-[#BAE6FD]">Cold (Bottom 3 · C1–C3)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#B91C1C]" />
                  <span>Other pockets</span>
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <span className="inline-block w-3 border-t border-dashed border-[#D4A44B]" />
                <span>
                  {insights.totalSpins > 0
                    ? `Avg ${insights.expectedCount.toFixed(2)}`
                    : 'Expected avg'}
                </span>
              </span>
            </div>
          </section>

          {/* SECTION 3: Range / Sector Breakdown (Zero & Dozens) */}
          <section
            aria-label="Session Range Distribution"
            className="border-t border-white/10 pt-4"
          >
            <h3 className="text-xs font-semibold text-[#E8DEC8]">
              Table Range Balance
            </h3>
            <div className="mt-2.5 grid grid-cols-2 gap-x-5 gap-y-2.5 sm:grid-cols-4">
              {insights.sectors.map((sec) => (
                <div key={sec.id} className="space-y-1">
                  <div className="flex items-baseline justify-between text-xs tabular-nums">
                    <span className="text-[#A8B8AF]">{sec.label}</span>
                    <span className="font-mono font-semibold text-[#FAF4E8]">
                      {sec.count}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${
                        sec.id === 'zero' ? 'bg-[#10B981]' : 'bg-[#D4A44B]'
                      }`}
                      style={{ width: `${Math.min(100, sec.percentage)}%` }}
                    />
                  </div>
                  <div className="font-mono text-[10.5px] text-[#8B9D94] tabular-nums">
                    {sec.percentage.toFixed(1)}%
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Footer Hint */}
        <div className="border-t border-white/10 bg-[#0A120F] px-5 py-3 text-[11px] text-[#95A69D] flex items-center justify-between gap-2">
          <span>Click any Hot, Cold, or chart bar to wager on that number.</span>
          <span className="font-mono text-[#B7B0A2] shrink-0">Shortcut: I / Esc</span>
        </div>
      </aside>
    </div>
  );
};
