import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  Compass,
  Eye,
  HelpCircle,
  Keyboard,
  Layers,
  Play,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  CHIP_DENOMINATIONS,
  ChipDenomination,
  WHEEL_NUMBERS,
  formatCurrency,
  getNumberColor,
} from '../game/rouletteEngine';
import {
  GUIDE_BET_ITEMS,
  GUIDE_CALL_BETS,
  GUIDE_GAMEPLAY_STEPS,
  GUIDE_SHORTCUTS,
  GUIDE_STRATEGIES,
  GUIDE_TABS,
  GuideBoardHighlight,
  GuideTabId,
  resolveGuideRuleHighlight,
  simulateGuideBetPayout,
} from '../game/guideEngine';

interface HowToPlayModalProps {
  selectedChip: ChipDenomination;
  isSpinning: boolean;
  isOnTable: boolean;
  activeHighlight: GuideBoardHighlight | null;
  onHoverRule: (highlight: GuideBoardHighlight | null) => void;
  onTryBet: (betId: string, label: string) => void;
  onTryCallBet: (betIds: string[], label: string) => void;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({
  selectedChip,
  isSpinning,
  isOnTable,
  activeHighlight,
  onHoverRule,
  onTryBet,
  onTryCallBet,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<GuideTabId>('flow');
  const [simBetId, setSimBetId] = useState<string>('guide_straight');
  const [simStake, setSimStake] = useState<number>(selectedChip);
  const [betGroupFilter, setBetGroupFilter] = useState<'all' | 'inside' | 'outside'>('all');

  const activeTabDef = useMemo(
    () => GUIDE_TABS.find((t) => t.id === activeTab) ?? GUIDE_TABS[0],
    [activeTab]
  );

  const payoutSim = useMemo(
    () => simulateGuideBetPayout(simBetId, simStake),
    [simBetId, simStake]
  );

  const filteredBetItems = useMemo(() => {
    if (betGroupFilter === 'all') return GUIDE_BET_ITEMS;
    return GUIDE_BET_ITEMS.filter((item) => item.group === betGroupFilter);
  }, [betGroupFilter]);

  const isBoardPreviewActive = isOnTable && activeHighlight !== null;

  const triggerRuleHover = (ruleId: string) => {
    const resolved = resolveGuideRuleHighlight(ruleId);
    onHoverRule(resolved);
  };

  const clearRuleHover = () => {
    onHoverRule(null);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 transition-colors duration-300 ${
        isBoardPreviewActive
          ? 'bg-black/20 pointer-events-none'
          : 'bg-black/75'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-modal-title"
      id="roulette-guide-modal"
      data-testid="how-to-play-modal"
      data-board-preview-active={isBoardPreviewActive ? 'true' : 'false'}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          clearRuleHover();
          onClose();
        }
      }}
    >
      <div
        className={`pointer-events-auto flex max-h-[88vh] w-full max-w-4xl flex-col rounded-xl border border-[#D4A44B]/55 text-[#F4EFE6] transition-colors duration-200 ${
          isBoardPreviewActive
            ? 'bg-[#0E1714]/55 shadow-[0_18px_48px_rgba(0,0,0,0.65)]'
            : 'bg-[#0E1714]/95 shadow-[0_28px_72px_rgba(0,0,0,0.9)]'
        }`}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E8C476]/15 px-5 py-3.5 sm:px-6">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#D4A44B]/45 bg-[#1C140A] text-[#F4D27A]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="how-to-play-modal-title"
                  className="font-display text-xl sm:text-2xl font-bold tracking-[0.06em] text-[#F4E6C3]"
                >
                  How to Play European Roulette
                </h2>
                <span className="rounded border border-[#D4A44B]/35 bg-[#1E160B] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#F4D27A]">
                  37 Pockets · 2.70% House Edge
                </span>
                {activeHighlight && (
                  <span
                    data-testid="guide-active-highlight-pill"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#F4D27A] bg-[#2D200C] px-2.5 py-0.5 text-xs font-bold text-[#F4D27A]"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Highlighting on Board: {activeHighlight.title} ({activeHighlight.numbers.length}{' '}
                      {activeHighlight.numbers.length === 1 ? 'pocket' : 'pockets'})
                    </span>
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[#9FB0A6]">
                {activeTabDef.summary}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              clearRuleHover();
              onClose();
            }}
            aria-label="Close How to Play Guide"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/15 bg-[#15221D] text-[#C8C0B2] hover:border-[#E8C476]/60 hover:text-[#FAF4E8] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F4D27A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Roulette Guide Sections"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0A110E]/90 px-5 py-2.5 sm:px-6"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {GUIDE_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`guide-tab-${tab.id}`}
                  onClick={() => {
                    clearRuleHover();
                    setActiveTab(tab.id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'border-[#F4D27A] bg-[#2D200D] text-[#F4D27A] shadow-[inset_0_0_0_1px_rgba(244,210,122,0.25)]'
                      : 'border-white/10 bg-[#121D18] text-[#B8C5BD] hover:border-[#E8C476]/40 hover:text-[#FAF4E8]'
                  }`}
                >
                  {tab.id === 'flow' && <Compass className="h-3.5 w-3.5" aria-hidden="true" />}
                  {tab.id === 'bets' && <Layers className="h-3.5 w-3.5" aria-hidden="true" />}
                  {tab.id === 'callbets' && <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
                  {tab.id === 'strategies' && (
                    <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {tab.id === 'controls' && <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{tab.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] font-medium text-[#E8C476]">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hover any rule card to spotlight the live Betting Board</span>
          </span>
        </div>

        {/* Scrollable Tab Panel Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {/* TAB 1: QUICK START & ROUND FLOW */}
          {activeTab === 'flow' && (
            <div data-testid="guide-panel-flow" className="space-y-6">
              {/* Goal Banner */}
              <div className="rounded-lg border border-[#D4A44B]/35 bg-gradient-to-r from-[#14241D]/90 via-[#12201A]/90 to-[#1A150C]/90 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#F4D27A]">
                      The Objective of Roulette
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#E6E0D4]">
                      Predict which of the <strong>37 numbered pockets</strong> (0 through 36) the
                      spinning ivory ball will land in. Hover over any step or bet rule below to see
                      its exact target area light up on the Betting Board behind this guide.
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 self-start sm:self-center">
                    <button
                      type="button"
                      onClick={() => setActiveTab('bets')}
                      className="rounded-md border border-[#D4A44B]/50 bg-[#2A1D0D] px-3 py-2 text-xs font-semibold text-[#F4D27A] hover:bg-[#3A2812] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Explore Bet Odds →
                    </button>
                  </div>
                </div>
              </div>

              {/* 4-Step Round Loop (Hovering highlights corresponding board areas) */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-[#F4E6C3]">
                    How a Round Plays Out (4 Steps)
                  </h3>
                  <span className="text-xs text-[#E8C476]">
                    Hover any step to preview its board area
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {GUIDE_GAMEPLAY_STEPS.map((step) => {
                    const ruleId = `step_${step.stepNumber}`;
                    const isHovered = activeHighlight?.ruleId === ruleId;
                    return (
                      <div
                        key={step.stepNumber}
                        data-testid={`guide-step-${step.stepNumber}`}
                        onMouseEnter={() => triggerRuleHover(ruleId)}
                        onMouseLeave={clearRuleHover}
                        onFocus={() => triggerRuleHover(ruleId)}
                        onBlur={clearRuleHover}
                        className={`flex flex-col justify-between rounded-lg border p-4 transition-all duration-150 ${
                          isHovered
                            ? 'border-[#F4D27A] bg-[#162720]/90 shadow-[0_0_24px_rgba(244,210,122,0.22)]'
                            : 'border-white/10 bg-[#121D19]/90 hover:border-[#D4A44B]/50'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex h-6 items-center rounded bg-[#2A1E0D] px-2 font-mono text-xs font-bold text-[#F4D27A] border border-[#D4A44B]/40">
                              STEP {step.stepNumber}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#E8C476]">
                              <Eye className="h-3 w-3" aria-hidden="true" />
                              <span>{step.subtitle}</span>
                            </span>
                          </div>
                          <h4 className="mt-2.5 text-base font-bold text-[#FAF4E8]">
                            {step.title}
                          </h4>
                          <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#C2CEC7]">
                            {step.description}
                          </p>
                        </div>

                        <div className="mt-3.5 flex items-start gap-2 rounded border border-[#D4A44B]/20 bg-[#0B120F]/90 p-2.5 text-xs text-[#E8C476]">
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5CE1A4]"
                            aria-hidden="true"
                          />
                          <span>
                            <strong>Pro Tip:</strong> {step.proTip}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* European Wheel Anatomy Strip (Hovering any pocket highlights it on the BettingBoard) */}
              <div className="rounded-lg border border-white/10 bg-[#121D19]/90 p-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                  <h3 className="text-sm font-semibold text-[#F4E6C3]">
                    Authentic European Single-Zero Wheel Sequence (Clockwise from 0)
                  </h3>
                  <span className="text-xs text-[#E8C476]">
                    Hover any pocket number to locate it on the Betting Board
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#A8B8AF]">
                  Unlike American double-zero (00) tables that carry a 5.26% house edge, European
                  Monte Carlo tables have only a single green <strong>0</strong>, cutting the house
                  advantage in half to <strong>2.70%</strong>.
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {WHEEL_NUMBERS.map((num) => {
                    const color = getNumberColor(num);
                    const isPocketActive =
                      activeHighlight?.ruleId === `pocket_${num}`;
                    return (
                      <button
                        key={num}
                        type="button"
                        data-testid={`guide-wheel-pocket-${num}`}
                        onMouseEnter={() =>
                          onHoverRule({
                            ruleId: `pocket_${num}`,
                            title: `Straight Pocket ${num}`,
                            payoutRatio: '35 : 1',
                            spotIds: [`num_${num}`],
                            numbers: [num],
                          })
                        }
                        onMouseLeave={clearRuleHover}
                        onClick={() => onTryBet(`num_${num}`, `Straight ${num}`)}
                        className={`inline-flex h-6 w-6 items-center justify-center rounded font-mono text-[11px] font-bold tabular-nums text-[#FAF7F0] transition-transform cursor-pointer ${
                          color === 'green'
                            ? 'bg-[#077A52] ring-1 ring-[#5CE1A4]'
                            : color === 'red'
                            ? 'bg-[#B91C1C]'
                            : 'bg-[#161E28] border border-white/15'
                        } ${
                          isPocketActive
                            ? 'scale-125 ring-2 ring-[#F4D27A]'
                            : 'hover:scale-110'
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: INSIDE & OUTSIDE BETS + INTERACTIVE PAYOUT CALCULATOR */}
          {activeTab === 'bets' && (
            <div data-testid="guide-panel-bets" className="space-y-6">
              {/* Interactive Payout Simulator Box */}
              <div
                data-testid="guide-payout-simulator"
                className="rounded-lg border border-[#D4A44B]/40 bg-[#131F1A]/90 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Calculator className="h-4 w-4 text-[#F4D27A]" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-[#F4E6C3]">
                      Interactive Payout & Odds Calculator
                    </h3>
                  </div>
                  <span className="text-xs text-[#9FB0A6]">
                    Selecting or hovering a bet type also highlights its zone on the table
                  </span>
                </div>

                <div className="mt-3.5 grid grid-cols-1 gap-4 lg:grid-cols-12">
                  {/* Controls */}
                  <div className="space-y-3 lg:col-span-7">
                    <div>
                      <label
                        htmlFor="guide-sim-bet-select"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-[#A8B8AF]"
                      >
                        Bet Type
                      </label>
                      <select
                        id="guide-sim-bet-select"
                        data-testid="guide-sim-bet-select"
                        value={simBetId}
                        onChange={(e) => {
                          setSimBetId(e.target.value);
                          triggerRuleHover(e.target.value);
                        }}
                        className="mt-1 h-9 w-full rounded-md border border-[#D4A44B]/40 bg-[#0A110E] px-3 text-xs sm:text-sm font-semibold text-[#FAF4E8] focus:border-[#F4D27A] focus:outline-none"
                      >
                        {GUIDE_BET_ITEMS.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} — {item.payoutRatio} ({item.winProbabilityPct}% chance)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#A8B8AF]">
                        Simulated Wager Stake
                      </span>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {CHIP_DENOMINATIONS.map((chip) => {
                          const active = simStake === chip;
                          return (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => setSimStake(chip)}
                              data-testid={`guide-sim-stake-${chip}`}
                              className={`h-8 rounded-md border px-3 font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#F4D27A] bg-[#2D200D] text-[#F4D27A]'
                                  : 'border-white/12 bg-[#0B120F] text-[#C2CEC7] hover:border-white/30'
                              }`}
                            >
                              {formatCurrency(chip)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Output Breakdown */}
                  <div className="grid grid-cols-3 gap-2.5 rounded-lg border border-white/10 bg-[#0A110E]/95 p-3.5 lg:col-span-5">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#96A79E]">
                        Odds / Coverage
                      </div>
                      <div
                        data-testid="guide-sim-odds"
                        className="mt-1 font-mono text-base font-bold text-[#F4D27A] tabular-nums"
                      >
                        {payoutSim.payoutRatio}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#8FA398] tabular-nums">
                        {payoutSim.coveredCount}/37 ({payoutSim.winProbabilityPct}%)
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#96A79E]">
                        Net Profit
                      </div>
                      <div
                        data-testid="guide-sim-profit"
                        className="mt-1 font-mono text-base font-bold text-[#5CE1A4] tabular-nums"
                      >
                        +{formatCurrency(payoutSim.profitIfWin)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#8FA398]">
                        Pure winnings
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#96A79E]">
                        Total Return
                      </div>
                      <div
                        data-testid="guide-sim-return"
                        className="mt-1 font-mono text-base font-bold text-[#FAF4E8] tabular-nums"
                      >
                        {formatCurrency(payoutSim.totalReturnIfWin)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#8FA398]">
                        Includes {formatCurrency(payoutSim.chipStake)} stake
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Filter Bar for Inside vs Outside Bets */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(['all', 'inside', 'outside'] as const).map((group) => {
                    const active = betGroupFilter === group;
                    const label =
                      group === 'all'
                        ? 'All Bet Types (8)'
                        : group === 'inside'
                        ? 'Inside Bets (High Payout)'
                        : 'Outside Bets (High Coverage)';
                    return (
                      <button
                        key={group}
                        type="button"
                        onClick={() => setBetGroupFilter(group)}
                        className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#D4A44B] bg-[#281D0D] text-[#F4D27A]'
                            : 'border-white/10 bg-[#121D19] text-[#A8B8AF] hover:border-white/25 hover:text-[#FAF4E8]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs text-[#E8C476]">
                  Hover any rule card to spotlight its area on the Betting Board
                </span>
              </div>

              {/* Bet Catalog Cards (Hovering highlights specific board spots & numbers) */}
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {filteredBetItems.map((item) => {
                  const isRuleHovered = activeHighlight?.ruleId === item.id;
                  return (
                    <div
                      key={item.id}
                      data-testid={`guide-bet-card-${item.id}`}
                      onMouseEnter={() => triggerRuleHover(item.id)}
                      onMouseLeave={clearRuleHover}
                      onFocus={() => triggerRuleHover(item.id)}
                      onBlur={clearRuleHover}
                      className={`flex flex-col justify-between rounded-lg border p-4 transition-all duration-150 ${
                        isRuleHovered
                          ? 'border-[#F4D27A] bg-[#162720]/90 shadow-[0_0_24px_rgba(244,210,122,0.25)]'
                          : 'border-white/10 bg-[#121D19]/90 hover:border-[#D4A44B]/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`rounded px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider ${
                                item.group === 'inside'
                                  ? 'bg-[#2C1E0D] text-[#F4D27A] border border-[#D4A44B]/40'
                                  : 'bg-[#122B21] text-[#6EE7B7] border border-[#10B981]/35'
                              }`}
                            >
                              {item.group === 'inside' ? 'Inside Bet' : 'Outside Bet'}
                            </span>
                            {isRuleHovered && (
                              <span className="inline-flex items-center gap-1 rounded bg-[#2D200C] px-1.5 py-0.5 text-[10px] font-semibold text-[#F4D27A]">
                                <Eye className="h-3 w-3" aria-hidden="true" />
                                <span>On Board</span>
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                            <span className="font-bold text-[#F4D27A]">
                              Pays {item.payoutRatio}
                            </span>
                            <span className="text-[#8FA398]">·</span>
                            <span className="text-[#C2CEC7]">
                              {item.winProbabilityPct}% ({item.coveredCount}/37)
                            </span>
                          </div>
                        </div>

                        <h4 className="mt-2.5 text-base font-bold text-[#FAF4E8]">
                          {item.name}
                        </h4>
                        <p className="mt-1 text-xs leading-relaxed text-[#C2CEC7]">
                          {item.description}
                        </p>
                        <p className="mt-2 text-xs text-[#E8C476]">
                          <strong>Where to click:</strong> {item.howToPlace}
                        </p>
                      </div>

                      <div className="mt-3.5 flex items-center justify-between border-t border-white/8 pt-3">
                        <span className="font-mono text-[11px] text-[#96A79E] tabular-nums">
                          {formatCurrency(selectedChip)} → Wins +
                          {formatCurrency(selectedChip * item.payoutMultiplier)}
                        </span>
                        <button
                          type="button"
                          disabled={isSpinning}
                          data-testid={`guide-try-bet-${item.sampleBetId}`}
                          onClick={() => {
                            clearRuleHover();
                            onTryBet(item.sampleBetId, item.name);
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#D4A44B]/50 bg-[#261B0B] px-3 text-xs font-semibold text-[#F4D27A] hover:bg-[#382710] hover:border-[#F4D27A] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                          <span>
                            {item.sampleLabel} ({formatCurrency(selectedChip)})
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: FRENCH CALL BETS (WHEEL SECTORS) */}
          {activeTab === 'callbets' && (
            <div data-testid="guide-panel-callbets" className="space-y-5">
              <div className="rounded-lg border border-[#D4A44B]/35 bg-[#131F1A]/90 p-4">
                <h3 className="text-sm font-bold text-[#F4E6C3]">
                  What Are French Call Bets (&ldquo;Annonces&rdquo;)?
                </h3>
                <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#C2CEC7]">
                  On the physical felt grid, numbers like <strong>0, 32, 15, 19</strong> sit far
                  apart—yet on the circular European wheel they are right next to each other. Hover
                  any French Call Bet below to see its exact multi-spot chip pattern light up across
                  the Betting Board.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {GUIDE_CALL_BETS.map((callBet) => {
                  const totalCost = callBet.chipsRequired * selectedChip;
                  const isRuleHovered = activeHighlight?.ruleId === callBet.id;
                  return (
                    <div
                      key={callBet.id}
                      data-testid={`guide-callbet-card-${callBet.id}`}
                      onMouseEnter={() => triggerRuleHover(callBet.id)}
                      onMouseLeave={clearRuleHover}
                      onFocus={() => triggerRuleHover(callBet.id)}
                      onBlur={clearRuleHover}
                      className={`flex flex-col justify-between rounded-lg border p-4 transition-all duration-150 ${
                        isRuleHovered
                          ? 'border-[#F4D27A] bg-[#162720]/90 shadow-[0_0_24px_rgba(244,210,122,0.25)]'
                          : 'border-white/10 bg-[#121D19]/90 hover:border-[#D4A44B]/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded border border-[#D4A44B]/40 bg-[#271C0B] px-2 py-0.5 font-mono text-[11px] font-bold text-[#F4D27A]">
                            {callBet.chipsRequired} Chips · {callBet.coveredCount} Numbers
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#5CE1A4] tabular-nums">
                            {callBet.winProbabilityPct}% Wheel Coverage
                          </span>
                        </div>

                        <h4 className="mt-2.5 text-base font-bold text-[#FAF4E8]">
                          {callBet.frenchName}
                        </h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#C2CEC7]">
                          {callBet.wheelArcDescription}
                        </p>

                        {/* Covered Pocket Badges */}
                        <div className="mt-3 flex flex-wrap items-center gap-1">
                          {callBet.coveredNumbers.map((num) => {
                            const color = getNumberColor(num);
                            return (
                              <span
                                key={num}
                                className={`inline-flex h-5 min-w-5 items-center justify-center rounded px-1 font-mono text-[10.5px] font-bold tabular-nums text-[#FAF7F0] ${
                                  color === 'green'
                                    ? 'bg-[#077A52]'
                                    : color === 'red'
                                    ? 'bg-[#B91C1C]'
                                    : 'bg-[#161E28] border border-white/15'
                                }`}
                              >
                                {num}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-white/8 pt-3">
                        <span className="font-mono text-xs text-[#96A79E] tabular-nums">
                          Total cost: {callBet.chipsRequired} × {formatCurrency(selectedChip)} ={' '}
                          <strong className="text-[#FAF4E8]">{formatCurrency(totalCost)}</strong>
                        </span>
                        <button
                          type="button"
                          disabled={isSpinning}
                          data-testid={`guide-try-callbet-${callBet.id}`}
                          onClick={() => {
                            clearRuleHover();
                            onTryCallBet(callBet.betIds, callBet.name);
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#D4A44B]/50 bg-[#261B0B] px-3 text-xs font-semibold text-[#F4D27A] hover:bg-[#382710] hover:border-[#F4D27A] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                          <span>Place {callBet.name}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: BETTING SYSTEMS & HOUSE EDGE */}
          {activeTab === 'strategies' && (
            <div data-testid="guide-panel-strategies" className="space-y-5">
              <div className="rounded-lg border border-[#D4A44B]/35 bg-[#131F1A]/90 p-4">
                <h3 className="text-sm font-bold text-[#F4E6C3]">
                  Using the Built-In Strategy Helper
                </h3>
                <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#C2CEC7]">
                  Above the betting grid, the <strong>Strategy Helper</strong> bar tracks your wins
                  and losses automatically. Hover any progression system below to spotlight the 1:1
                  even-money outside betting boxes where it operates.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {GUIDE_STRATEGIES.map((strat) => {
                  const isRuleHovered = activeHighlight?.ruleId === strat.id;
                  return (
                    <div
                      key={strat.id}
                      data-testid={`guide-strategy-card-${strat.id}`}
                      onMouseEnter={() => triggerRuleHover(strat.id)}
                      onMouseLeave={clearRuleHover}
                      onFocus={() => triggerRuleHover(strat.id)}
                      onBlur={clearRuleHover}
                      className={`flex flex-col justify-between rounded-lg border p-4 transition-all duration-150 ${
                        isRuleHovered
                          ? 'border-[#F4D27A] bg-[#162720]/90 shadow-[0_0_24px_rgba(244,210,122,0.25)]'
                          : 'border-white/10 bg-[#121D19]/90 hover:border-[#D4A44B]/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-base font-bold text-[#FAF4E8]">{strat.name}</h4>
                          <span
                            className={`rounded px-2 py-0.5 text-[10.5px] font-bold uppercase ${
                              strat.riskProfile === 'High'
                                ? 'bg-[#351515] text-[#FCA5A5] border border-[#EF4444]/40'
                                : strat.riskProfile === 'Moderate'
                                ? 'bg-[#2C200D] text-[#F4D27A] border border-[#D4A44B]/40'
                                : 'bg-[#102A20] text-[#6EE7B7] border border-[#10B981]/35'
                            }`}
                          >
                            {strat.riskProfile} Risk
                          </span>
                        </div>

                        <p className="mt-1.5 text-xs text-[#9FB0A6]">
                          <strong>Best For:</strong> {strat.idealFor}
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-[#D8E2DC]">
                          {strat.progressionRule}
                        </p>

                        <div className="mt-3 rounded border border-white/8 bg-[#0A110E] px-2.5 py-2 font-mono text-xs text-[#F4D27A]">
                          Example: {strat.exampleSequence}
                        </div>
                      </div>

                      <p className="mt-3 border-t border-white/8 pt-2.5 text-[11.5px] text-[#A8B8AF]">
                        <strong>Bankroll Note:</strong> {strat.cautionNote}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: CONTROLS, SHORTCUTS & ANALYTICS */}
          {activeTab === 'controls' && (
            <div data-testid="guide-panel-controls" className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-white/10 bg-[#121D19]/90 p-4">
                  <h3 className="text-sm font-bold text-[#F4E6C3]">
                    Mouse & Felt Interactions
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#C2CEC7]">
                    <li>
                      • <strong>Left-Click any spot:</strong> Adds your selected chip denomination to
                      that number, split border, corner intersection, or outside box.
                    </li>
                    <li>
                      • <strong>Right-Click any spot:</strong> Instantly sweeps and refunds the
                      entire stack of chips from that spot back into your bankroll.
                    </li>
                    <li>
                      • <strong>Hover Preview:</strong> Hover over any rule in this guide or any
                      Split, Corner, Dozen, Column, or Call Bet button to highlight all covered
                      numbers on the felt.
                    </li>
                    <li>
                      • <strong>Payout Toasts:</strong> When a winning number hits, animated badges
                      rise directly over every winning stack showing total return and net profit.
                    </li>
                  </ul>
                </div>

                <div className="rounded-lg border border-white/10 bg-[#121D19]/90 p-4">
                  <h3 className="text-sm font-bold text-[#F4E6C3]">
                    Theatre Mode & Analytics Drawers
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#C2CEC7]">
                    <li>
                      • <strong>Theatre Mode Spotlight:</strong> Clicking Spin dims the top bar and
                      betting table so your full attention stays on the spinning wheel and ball until
                      the pocket is decided.
                    </li>
                    <li>
                      • <strong>Spin Insights Drawer [I]:</strong> Slide-out left drawer with a full
                      37-pocket frequency bar chart and Top 3 Hot / Bottom 3 Cold numbers.
                    </li>
                    <li>
                      • <strong>Statistics Dashboard:</strong> Full session breakdown of Red/Black
                      ratios, Odd/Even parity, and drought counters with 1-click quick betting.
                    </li>
                    <li>
                      • <strong>Instant Free Refills:</strong> Click <strong>+$1,000</strong> in the
                      top rail anytime to top up your simulated bankroll.
                    </li>
                  </ul>
                </div>
              </div>

              {/* Keyboard Shortcuts Table */}
              <div className="rounded-lg border border-white/10 bg-[#121D19]/90 p-4">
                <h3 className="text-sm font-bold text-[#F4E6C3]">
                  Keyboard Shortcuts Reference
                </h3>
                <div className="mt-3 divide-y divide-white/8 text-xs">
                  {GUIDE_SHORTCUTS.map((sc) => (
                    <div
                      key={sc.keyLabel}
                      className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-2.5">
                        <kbd className="inline-flex min-w-[76px] items-center justify-center rounded border border-[#D4A44B]/40 bg-[#0A110E] px-2 py-1 font-mono text-xs font-bold text-[#F4D27A]">
                          {sc.keyLabel}
                        </kbd>
                        <span className="font-medium text-[#FAF4E8]">{sc.action}</span>
                      </div>
                      <span className="text-[#8FA398]">{sc.context}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0A110E]/95 px-5 py-3.5 sm:px-6 rounded-b-xl">
          <div className="flex items-center gap-2 text-xs text-[#96A79E]">
            <HelpCircle className="h-3.5 w-3.5 text-[#D4A44B]" aria-hidden="true" />
            <span>
              {isOnTable
                ? 'Hover any rule card above to spotlight the live Betting Board behind this guide.'
                : 'Click "Enter Table" or any "Try on Felt" button to start playing right away.'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                clearRuleHover();
                onClose();
              }}
              className="h-9 rounded-md bg-[#D4A44B] px-5 text-sm font-bold text-[#140E05] hover:bg-[#E4B861] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FAF4E8]"
            >
              {isOnTable ? 'Back to Table' : 'Got It'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
