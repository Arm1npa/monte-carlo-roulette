export type StrategyId = 'none' | 'martingale' | 'dalembert' | 'fibonacci' | 'paroli';

export type StrategyTargetSpot =
  | 'out_red'
  | 'out_black'
  | 'out_even'
  | 'out_odd'
  | 'out_low'
  | 'out_high';

export interface StrategyDefinition {
  id: StrategyId;
  name: string;
  summary: string;
}

export interface StrategyState {
  strategyId: StrategyId;
  baseUnit: number;
  targetSpot: StrategyTargetSpot;
  /** Current multiplier or index used by active progression */
  stepIndex: number;
  /** Consecutive wins tracker (used by Paroli) */
  consecutiveWins: number;
  /** Last resolved round outcome relevant to strategy */
  lastOutcome: 'none' | 'win' | 'loss';
  /** Raw computed suggestion before bankroll cap */
  rawSuggestedBet: number;
  /** Human-readable explanation of why this bet is suggested */
  rationale: string;
}

export const STRATEGY_CATALOG: readonly StrategyDefinition[] = [
  {
    id: 'none',
    name: 'Manual (Off)',
    summary: 'Freeform wagering with no automated progression.',
  },
  {
    id: 'martingale',
    name: 'Martingale',
    summary: 'Double wager after each loss; reset to base unit on win.',
  },
  {
    id: 'dalembert',
    name: "D'Alembert",
    summary: 'Add 1 unit after a loss; subtract 1 unit after a win (min 1 unit).',
  },
  {
    id: 'fibonacci',
    name: 'Fibonacci',
    summary: 'Advance 1 step in Fibonacci sequence on loss; step back 2 on win.',
  },
  {
    id: 'paroli',
    name: 'Paroli (3-Win)',
    summary: 'Double wager after a win up to 3 straight wins; reset on loss.',
  },
] as const;

export const STRATEGY_BASE_UNITS = [5, 10, 25, 50, 100] as const;

export const STRATEGY_TARGET_OPTIONS: ReadonlyArray<{
  id: StrategyTargetSpot;
  label: string;
}> = [
  { id: 'out_red', label: 'Red (1:1)' },
  { id: 'out_black', label: 'Black (1:1)' },
  { id: 'out_even', label: 'Even (1:1)' },
  { id: 'out_odd', label: 'Odd (1:1)' },
  { id: 'out_low', label: '1–18 (1:1)' },
  { id: 'out_high', label: '19–36 (1:1)' },
];

const FIB_SEQUENCE = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144] as const;

export function createInitialStrategyState(
  strategyId: StrategyId = 'none',
  baseUnit = 25,
  targetSpot: StrategyTargetSpot = 'out_red'
): StrategyState {
  if (strategyId === 'none') {
    return {
      strategyId: 'none',
      baseUnit,
      targetSpot,
      stepIndex: 0,
      consecutiveWins: 0,
      lastOutcome: 'none',
      rawSuggestedBet: 0,
      rationale: 'Select a betting system to receive automated next-spin suggestions.',
    };
  }

  return {
    strategyId,
    baseUnit,
    targetSpot,
    stepIndex: 0,
    consecutiveWins: 0,
    lastOutcome: 'none',
    rawSuggestedBet: baseUnit,
    rationale: `Starting ${getStrategyName(strategyId)} at 1× base unit ($${baseUnit}).`,
  };
}

export function getStrategyName(id: StrategyId): string {
  return STRATEGY_CATALOG.find((s) => s.id === id)?.name ?? 'Manual';
}

export function changeStrategy(
  current: StrategyState,
  nextStrategyId: StrategyId
): StrategyState {
  return createInitialStrategyState(nextStrategyId, current.baseUnit, current.targetSpot);
}

export function changeStrategyBaseUnit(
  current: StrategyState,
  nextBaseUnit: number
): StrategyState {
  const safeBase = Math.max(1, Math.round(nextBaseUnit));
  if (current.strategyId === 'none') {
    return { ...current, baseUnit: safeBase };
  }
  const multiplier = getMultiplierForStep(current.strategyId, current.stepIndex);
  const nextRaw = safeBase * multiplier;
  return {
    ...current,
    baseUnit: safeBase,
    rawSuggestedBet: nextRaw,
    rationale:
      current.lastOutcome === 'none'
        ? `Starting ${getStrategyName(current.strategyId)} at 1× base unit ($${safeBase}).`
        : `Updated base to $${safeBase} → ${multiplier}× unit ($${nextRaw}).`,
  };
}

export function changeStrategyTarget(
  current: StrategyState,
  targetSpot: StrategyTargetSpot
): StrategyState {
  return { ...current, targetSpot };
}

function getMultiplierForStep(strategyId: StrategyId, stepIndex: number): number {
  const idx = Math.max(0, stepIndex);
  switch (strategyId) {
    case 'martingale':
      return Math.pow(2, Math.min(idx, 8)); // capped at 256x to prevent runaway overflow
    case 'dalembert':
      return idx + 1;
    case 'fibonacci':
      return FIB_SEQUENCE[Math.min(idx, FIB_SEQUENCE.length - 1)];
    case 'paroli':
      return Math.pow(2, Math.min(idx, 2)); // 1x -> 2x -> 4x
    case 'none':
    default:
      return 0;
  }
}

/**
 * Advances the strategy state after a spin completes based on whether the round was a net win or loss.
 * A spin counts as a win when netProfit > 0 (or totalReturn > totalBet).
 */
export function advanceStrategyAfterSpin(
  current: StrategyState,
  roundNetProfit: number,
  hadWager: boolean
): StrategyState {
  if (current.strategyId === 'none' || !hadWager) {
    return current;
  }

  const isWin = roundNetProfit > 0;
  const outcome: 'win' | 'loss' = isWin ? 'win' : 'loss';

  if (current.strategyId === 'martingale') {
    if (isWin) {
      return {
        ...current,
        stepIndex: 0,
        consecutiveWins: current.consecutiveWins + 1,
        lastOutcome: outcome,
        rawSuggestedBet: current.baseUnit,
        rationale: `Previous spin won → Reset to 1× base ($${current.baseUnit}).`,
      };
    }
    const nextStep = Math.min(current.stepIndex + 1, 8);
    const mult = getMultiplierForStep('martingale', nextStep);
    const nextBet = current.baseUnit * mult;
    return {
      ...current,
      stepIndex: nextStep,
      consecutiveWins: 0,
      lastOutcome: outcome,
      rawSuggestedBet: nextBet,
      rationale: `Previous spin lost → Double to ${mult}× base ($${nextBet}).`,
    };
  }

  if (current.strategyId === 'dalembert') {
    if (isWin) {
      const nextStep = Math.max(0, current.stepIndex - 1);
      const mult = getMultiplierForStep('dalembert', nextStep);
      const nextBet = current.baseUnit * mult;
      return {
        ...current,
        stepIndex: nextStep,
        consecutiveWins: current.consecutiveWins + 1,
        lastOutcome: outcome,
        rawSuggestedBet: nextBet,
        rationale:
          current.stepIndex === 0
            ? `Previous spin won → Hold at 1× base ($${nextBet}).`
            : `Previous spin won → Step down to ${mult}× base ($${nextBet}).`,
      };
    }
    const nextStep = current.stepIndex + 1;
    const mult = getMultiplierForStep('dalembert', nextStep);
    const nextBet = current.baseUnit * mult;
    return {
      ...current,
      stepIndex: nextStep,
      consecutiveWins: 0,
      lastOutcome: outcome,
      rawSuggestedBet: nextBet,
      rationale: `Previous spin lost → Step up +1 unit to ${mult}× base ($${nextBet}).`,
    };
  }

  if (current.strategyId === 'fibonacci') {
    if (isWin) {
      const nextStep = Math.max(0, current.stepIndex - 2);
      const mult = getMultiplierForStep('fibonacci', nextStep);
      const nextBet = current.baseUnit * mult;
      return {
        ...current,
        stepIndex: nextStep,
        consecutiveWins: current.consecutiveWins + 1,
        lastOutcome: outcome,
        rawSuggestedBet: nextBet,
        rationale: `Previous spin won → Step back 2 in Fibonacci to ${mult}× ($${nextBet}).`,
      };
    }
    const nextStep = Math.min(current.stepIndex + 1, FIB_SEQUENCE.length - 1);
    const mult = getMultiplierForStep('fibonacci', nextStep);
    const nextBet = current.baseUnit * mult;
    return {
      ...current,
      stepIndex: nextStep,
      consecutiveWins: 0,
      lastOutcome: outcome,
      rawSuggestedBet: nextBet,
      rationale: `Previous spin lost → Advance Fibonacci to ${mult}× ($${nextBet}).`,
    };
  }

  // Paroli (Reverse Martingale — 3-win cycle)
  if (isWin) {
    const nextWins = current.consecutiveWins + 1;
    if (nextWins >= 3) {
      return {
        ...current,
        stepIndex: 0,
        consecutiveWins: 0,
        lastOutcome: outcome,
        rawSuggestedBet: current.baseUnit,
        rationale: `3-win Paroli streak complete → Lock profit & reset to $${current.baseUnit}.`,
      };
    }
    const nextStep = Math.min(nextWins, 2);
    const mult = getMultiplierForStep('paroli', nextStep);
    const nextBet = current.baseUnit * mult;
    return {
      ...current,
      stepIndex: nextStep,
      consecutiveWins: nextWins,
      lastOutcome: outcome,
      rawSuggestedBet: nextBet,
      rationale: `Win streak (${nextWins}/3) → Press wager to ${mult}× ($${nextBet}).`,
    };
  }

  return {
    ...current,
    stepIndex: 0,
    consecutiveWins: 0,
    lastOutcome: outcome,
    rawSuggestedBet: current.baseUnit,
    rationale: `Previous spin lost → Reset Paroli to 1× base ($${current.baseUnit}).`,
  };
}

/**
 * Computes the actionable wager clamped to available balance.
 */
export function getActionableSuggestion(
  state: StrategyState,
  availableBalance: number
): {
  suggestedAmount: number;
  isCapped: boolean;
} {
  if (state.strategyId === 'none' || state.rawSuggestedBet <= 0) {
    return { suggestedAmount: 0, isCapped: false };
  }
  if (availableBalance <= 0) {
    return { suggestedAmount: 0, isCapped: true };
  }
  if (state.rawSuggestedBet > availableBalance) {
    return { suggestedAmount: availableBalance, isCapped: true };
  }
  return { suggestedAmount: state.rawSuggestedBet, isCapped: false };
}
