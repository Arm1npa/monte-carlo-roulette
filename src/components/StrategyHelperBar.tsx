import React from 'react';
import { RotateCcw, ArrowRight } from 'lucide-react';
import {
  STRATEGY_BASE_UNITS,
  STRATEGY_CATALOG,
  STRATEGY_TARGET_OPTIONS,
  StrategyId,
  StrategyState,
  StrategyTargetSpot,
  getActionableSuggestion,
} from '../game/strategyEngine';
import { BET_CATALOG, formatCurrency } from '../game/rouletteEngine';

interface StrategyHelperBarProps {
  strategy: StrategyState;
  balance: number;
  isSpinning: boolean;
  onSelectStrategy: (id: StrategyId) => void;
  onSelectBaseUnit: (unit: number) => void;
  onSelectTarget: (target: StrategyTargetSpot) => void;
  onApplySuggestion: (spotId: StrategyTargetSpot, amount: number) => void;
  onHoverTargetNumbers: (nums: readonly number[] | undefined) => void;
  onResetStrategy: () => void;
}

export const StrategyHelperBar: React.FC<StrategyHelperBarProps> = ({
  strategy,
  balance,
  isSpinning,
  onSelectStrategy,
  onSelectBaseUnit,
  onSelectTarget,
  onApplySuggestion,
  onHoverTargetNumbers,
  onResetStrategy,
}) => {
  const isActive = strategy.strategyId !== 'none';
  const { suggestedAmount, isCapped } = getActionableSuggestion(strategy, balance);
  const currentDef = STRATEGY_CATALOG.find((s) => s.id === strategy.strategyId);

  return (
    <div
      className="flex flex-col gap-2.5 rounded-lg border border-[#E8C476]/25 bg-[#072419]/90 px-3.5 py-2.5"
      role="region"
      aria-label="Strategy Helper"
      data-testid="strategy-helper-bar"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {/* Left: Strategy Selector & Optional Base / Target Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <label
              htmlFor="strategy-select"
              className="text-xs font-semibold uppercase tracking-[0.12em] text-[#D4A44B] whitespace-nowrap"
            >
              Strategy Helper
            </label>
            <select
              id="strategy-select"
              aria-label="Betting Strategy"
              disabled={isSpinning}
              value={strategy.strategyId}
              onChange={(e) => onSelectStrategy(e.target.value as StrategyId)}
              className="h-8 rounded border border-[#E8C476]/35 bg-[#0E2F21] px-2.5 text-xs font-semibold text-[#FAF4E8] focus-visible:outline-2 focus-visible:outline-[#F4D27A] cursor-pointer disabled:opacity-50"
            >
              {STRATEGY_CATALOG.map((item) => (
                <option key={item.id} value={item.id} className="bg-[#0F1A16] text-[#FAF4E8]">
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          {isActive && (
            <>
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="strategy-base-select"
                  className="text-[11px] font-medium text-[#A9BEB2] whitespace-nowrap"
                >
                  Base
                </label>
                <select
                  id="strategy-base-select"
                  aria-label="Strategy Base Unit"
                  disabled={isSpinning}
                  value={strategy.baseUnit}
                  onChange={(e) => onSelectBaseUnit(Number(e.target.value))}
                  className="h-8 rounded border border-[#E8C476]/25 bg-[#0E2F21] px-2 font-mono text-xs font-semibold tabular-nums text-[#FAF4E8] focus-visible:outline-2 focus-visible:outline-[#F4D27A] cursor-pointer disabled:opacity-50"
                >
                  {STRATEGY_BASE_UNITS.map((unit) => (
                    <option key={unit} value={unit} className="bg-[#0F1A16] text-[#FAF4E8]">
                      ${unit}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="strategy-target-select"
                  className="text-[11px] font-medium text-[#A9BEB2] whitespace-nowrap"
                >
                  Target
                </label>
                <select
                  id="strategy-target-select"
                  aria-label="Strategy Target Bet"
                  disabled={isSpinning}
                  value={strategy.targetSpot}
                  onChange={(e) => onSelectTarget(e.target.value as StrategyTargetSpot)}
                  className="h-8 rounded border border-[#E8C476]/25 bg-[#0E2F21] px-2 text-xs font-medium text-[#FAF4E8] focus-visible:outline-2 focus-visible:outline-[#F4D27A] cursor-pointer disabled:opacity-50"
                >
                  {STRATEGY_TARGET_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-[#0F1A16] text-[#FAF4E8]">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>

        {/* Right: Suggested Next Bet Readout + One-Click Apply */}
        {isActive ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-baseline gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#A9BEB2]">
                Suggested Bet
              </span>
              <span
                data-testid="strategy-suggested-amount"
                className="font-mono text-sm font-bold tabular-nums text-[#F4D27A]"
              >
                {formatCurrency(suggestedAmount)}
              </span>
              {isCapped && (
                <span className="text-[11px] font-medium text-[#F59E0B]">
                  (capped to balance)
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={isSpinning || suggestedAmount <= 0}
              onClick={() => onApplySuggestion(strategy.targetSpot, suggestedAmount)}
              onMouseEnter={() => onHoverTargetNumbers(BET_CATALOG[strategy.targetSpot]?.numbers)}
              onMouseLeave={() => onHoverTargetNumbers(undefined)}
              aria-label={`Apply suggested ${formatCurrency(suggestedAmount)} bet`}
              className="inline-flex h-8 items-center gap-1 rounded bg-[#D4A44B] px-3 text-xs font-bold text-[#140E05] hover:bg-[#E4B861] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FAF4E8]"
            >
              <span>Apply {formatCurrency(suggestedAmount)}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={isSpinning}
              onClick={onResetStrategy}
              aria-label="Reset strategy progression"
              title="Reset progression to base unit"
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E8C476]/25 bg-[#0B2B1E] text-[#B8CABF] hover:border-[#E8C476]/60 hover:text-[#FAF4E8] transition-colors cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <p className="text-xs text-[#9BB2A5]">
            {currentDef?.summary ?? 'Choose Martingale, D’Alembert, Fibonacci, or Paroli for automated bet sizing.'}
          </p>
        )}
      </div>

      {/* Live Progression Rationale Line when Active */}
      {isActive && (
        <div
          data-testid="strategy-rationale"
          className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-1.5 text-xs text-[#B7C9BE]"
        >
          <span>{strategy.rationale}</span>
          <span className="text-[11px] text-[#8DA597]">{currentDef?.summary}</span>
        </div>
      )}
    </div>
  );
};
