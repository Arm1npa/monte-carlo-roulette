import {
  BET_CATALOG,
  CALL_BET_PRESETS,
  WHEEL_NUMBERS,
  formatCurrency,
} from './rouletteEngine';

export type GuideTabId = 'flow' | 'bets' | 'callbets' | 'strategies' | 'controls';

export interface GuideBoardHighlight {
  ruleId: string;
  title: string;
  payoutRatio?: string;
  spotIds: readonly string[];
  numbers: readonly number[];
}

export interface GuideTabDefinition {
  id: GuideTabId;
  label: string;
  shortLabel: string;
  summary: string;
}

export interface GuideGameplayStep {
  stepNumber: number;
  title: string;
  subtitle: string;
  description: string;
  proTip: string;
  highlight?: GuideBoardHighlight;
}

export interface GuideBetItem {
  id: string;
  name: string;
  group: 'inside' | 'outside';
  payoutRatio: string;
  payoutMultiplier: number;
  coveredCount: number;
  winProbabilityPct: number;
  howToPlace: string;
  description: string;
  sampleBetId: string;
  sampleLabel: string;
  coveredNumbers: readonly number[];
  highlightSpotIds: readonly string[];
}

export interface GuideCallBetItem {
  id: string;
  name: string;
  frenchName: string;
  chipsRequired: number;
  coveredCount: number;
  winProbabilityPct: number;
  wheelArcDescription: string;
  betIds: string[];
  coveredNumbers: number[];
}

export interface GuideStrategyItem {
  id: string;
  name: string;
  riskProfile: 'Moderate' | 'High' | 'Conservative';
  idealFor: string;
  progressionRule: string;
  exampleSequence: string;
  cautionNote: string;
  highlightSpotIds: readonly string[];
  coveredNumbers: readonly number[];
}

export interface GuideShortcutItem {
  keyLabel: string;
  action: string;
  context: string;
}

export interface PayoutSimulationResult {
  betName: string;
  payoutRatio: string;
  chipStake: number;
  profitIfWin: number;
  totalReturnIfWin: number;
  winProbabilityPct: number;
  coveredCount: number;
}

const ALL_37_NUMBERS: readonly number[] = Array.from({ length: 37 }, (_, i) => i);

export const GUIDE_TABS: readonly GuideTabDefinition[] = [
  {
    id: 'flow',
    label: 'Quick Start & Flow',
    shortLabel: '1. Quick Start',
    summary:
      'Hover any step or rule to spotlight its live area on the Betting Board behind the guide.',
  },
  {
    id: 'bets',
    label: 'Inside & Outside Bets',
    shortLabel: '2. Bet Types & Odds',
    summary:
      'Hover any inside or outside bet rule to highlight the exact betting zones and covered numbers on the felt.',
  },
  {
    id: 'callbets',
    label: 'French Call Bets',
    shortLabel: '3. French Call Bets',
    summary:
      'Hover Voisins du Zéro, Tiers, Orphelins, or Zero Spiel to light up their exact multi-chip placement on the board.',
  },
  {
    id: 'strategies',
    label: 'Betting Systems',
    shortLabel: '4. Strategies & Edge',
    summary:
      'Hover any progression system to highlight the 1:1 even-money outside boxes where that system operates.',
  },
  {
    id: 'controls',
    label: 'Table Controls & Shortcuts',
    shortLabel: '5. Controls & Keys',
    summary:
      'Reference all mouse interactions, keyboard shortcuts, Theatre Mode spotlight behavior, and analytics drawers.',
  },
];

export const GUIDE_GAMEPLAY_STEPS: readonly GuideGameplayStep[] = [
  {
    stepNumber: 1,
    title: 'Select Your Chip Denomination',
    subtitle: '$1 · $5 · $25 · $100 · $500 rack',
    description:
      'Pick a chip value from the bottom rack (or press keys 1–5). Your active chip determines how much is added each time you click a spot on the felt.',
    proTip:
      'You can mix different chip denominations on the same spot to build any custom wager.',
    highlight: {
      ruleId: 'step_1',
      title: 'Step 1 · Full 37-Pocket European Layout (0–36)',
      spotIds: ['num_0', 'num_17', 'out_red', 'out_black'],
      numbers: ALL_37_NUMBERS,
    },
  },
  {
    stepNumber: 2,
    title: 'Place Inside, Outside, or Call Bets',
    subtitle: 'Stack chips anywhere on the baize felt',
    description:
      'Click the center of any number for a Straight Up bet (35:1), the line between two numbers for a Split (17:1), a four-number intersection for a Corner (8:1), or the outer boxes for Dozens, Columns, Red/Black, Odd/Even, and High/Low.',
    proTip:
      'Hover over any spot or French Call Bet button to highlight every covered pocket on the felt before committing your chips.',
    highlight: {
      ruleId: 'step_2',
      title: 'Step 2 · Inside & Outside Wager Hotspots',
      spotIds: ['num_17', 'split_17_20', 'corner_16_17_19_20', 'doz_2', 'out_red'],
      numbers: [16, 17, 19, 20],
    },
  },
  {
    stepNumber: 3,
    title: 'Launch the Spin in Theatre Mode',
    subtitle: 'No More Bets · Ball in play',
    description:
      'Click Spin (or press Space). The room smoothly dims into Theatre Mode, spotlighting the 37-pocket European wheel as the rotor and ivory ball spin in opposite directions.',
    proTip:
      'Toggle Fast Spin [F] in the top rail whenever you want rapid 1.5-second resolution for testing betting systems.',
    highlight: {
      ruleId: 'step_3',
      title: 'Step 3 · Single-Zero House Pocket & Wheel Targets',
      spotIds: ['num_0'],
      numbers: [0],
    },
  },
  {
    stepNumber: 4,
    title: 'Collect Payouts & Analyze Trends',
    subtitle: 'Animated Payout Toasts & Spin Insights',
    description:
      'When the ball settles into the winning pocket, every winning stack displays an animated Payout Toast showing total return and net profit. Use Rebet [R] or 2x Double [D] for the next round.',
    proTip:
      'Open Spin Insights [I] or Stats in the top rail to inspect hot/cold numbers, color balance, and parity ratios.',
    highlight: {
      ruleId: 'step_4',
      title: 'Step 4 · Winning Number & Outside Payout Zones',
      spotIds: ['num_17', 'col_2', 'doz_2', 'out_black', 'out_odd', 'out_low'],
      numbers: [17],
    },
  },
];

const TOTAL_EUROPEAN_POCKETS = WHEEL_NUMBERS.length; // 37

export const GUIDE_BET_ITEMS: readonly GuideBetItem[] = [
  {
    id: 'guide_straight',
    name: 'Straight Up (Single Number)',
    group: 'inside',
    payoutRatio: '35 : 1',
    payoutMultiplier: 35,
    coveredCount: 1,
    winProbabilityPct: Number(((1 / TOTAL_EUROPEAN_POCKETS) * 100).toFixed(2)),
    howToPlace: 'Click directly inside any number box (0 through 36).',
    description:
      'The highest-paying roulette wager. If the ball lands on your exact number, you win 35 times your wager plus your original stake back (36x total return).',
    sampleBetId: 'num_17',
    sampleLabel: 'Try Straight 17',
    coveredNumbers: BET_CATALOG.num_17.numbers,
    highlightSpotIds: ['num_17'],
  },
  {
    id: 'guide_split',
    name: 'Split Bet (2 Adjacent Numbers)',
    group: 'inside',
    payoutRatio: '17 : 1',
    payoutMultiplier: 17,
    coveredCount: 2,
    winProbabilityPct: Number(((2 / TOTAL_EUROPEAN_POCKETS) * 100).toFixed(2)),
    howToPlace: 'Click the shared horizontal or vertical border between any two adjacent numbers.',
    description:
      'Covers two neighboring numbers on the layout with a single chip. Wins if either number hits.',
    sampleBetId: 'split_17_20',
    sampleLabel: 'Try Split 17/20',
    coveredNumbers: BET_CATALOG.split_17_20.numbers,
    highlightSpotIds: ['split_17_20', 'num_17', 'num_20'],
  },
  {
    id: 'guide_corner',
    name: 'Corner / Carre (4 Numbers)',
    group: 'inside',
    payoutRatio: '8 : 1',
    payoutMultiplier: 8,
    coveredCount: 4,
    winProbabilityPct: Number(((4 / TOTAL_EUROPEAN_POCKETS) * 100).toFixed(2)),
    howToPlace: 'Click the four-way intersection corner where four numbers meet.',
    description:
      'A popular inside wager that places one chip at the crosshairs of four numbers, paying 8:1 if any of the four pockets hits.',
    sampleBetId: 'corner_16_17_19_20',
    sampleLabel: 'Try Corner 16/17/19/20',
    coveredNumbers: BET_CATALOG.corner_16_17_19_20.numbers,
    highlightSpotIds: ['corner_16_17_19_20', 'num_16', 'num_17', 'num_19', 'num_20'],
  },
  {
    id: 'guide_dozen',
    name: 'Dozen Bet (1st / 2nd / 3rd 12)',
    group: 'outside',
    payoutRatio: '2 : 1',
    payoutMultiplier: 2,
    coveredCount: 12,
    winProbabilityPct: Number(((12 / TOTAL_EUROPEAN_POCKETS) * 100).toFixed(2)),
    howToPlace: 'Click "1st 12" (1–12), "2nd 12" (13–24), or "3rd 12" (25–36).',
    description:
      'Covers 12 consecutive numbers at once (nearly a third of the wheel). Pays double your wager in profit (3x total return). Zero (0) is not included.',
    sampleBetId: 'doz_2',
    sampleLabel: 'Try 2nd 12 (13–24)',
    coveredNumbers: BET_CATALOG.doz_2.numbers,
    highlightSpotIds: ['doz_2', 'doz_1', 'doz_3'],
  },
  {
    id: 'guide_column',
    name: 'Column Bet (2:1 Vertical Line)',
    group: 'outside',
    payoutRatio: '2 : 1',
    payoutMultiplier: 2,
    coveredCount: 12,
    winProbabilityPct: Number(((12 / TOTAL_EUROPEAN_POCKETS) * 100).toFixed(2)),
    howToPlace: 'Click one of the three "2:1" boxes on the right edge of the grid.',
    description:
      'Covers all 12 numbers along an entire horizontal row of the felt layout. Pays 2:1 profit if any number in that line hits.',
    sampleBetId: 'col_2',
    sampleLabel: 'Try Middle Column (2:1)',
    coveredNumbers: BET_CATALOG.col_2.numbers,
    highlightSpotIds: ['col_2', 'col_1', 'col_3'],
  },
  {
    id: 'guide_color',
    name: 'Red or Black (Even Money)',
    group: 'outside',
    payoutRatio: '1 : 1',
    payoutMultiplier: 1,
    coveredCount: 18,
    winProbabilityPct: Number(((18 / TOTAL_EUROPEAN_POCKETS) * 100).toFixed(2)),
    howToPlace: 'Click the crimson "RED" diamond or obsidian "BLACK" box along the bottom.',
    description:
      'Wager on the color of the winning pocket. Covers 18 of 37 pockets and pays 1:1 even money. Ideal for steady bankroll play and progressive systems.',
    sampleBetId: 'out_red',
    sampleLabel: 'Try Red (1:1)',
    coveredNumbers: BET_CATALOG.out_red.numbers,
    highlightSpotIds: ['out_red', 'out_black'],
  },
  {
    id: 'guide_parity',
    name: 'Even or Odd (Even Money)',
    group: 'outside',
    payoutRatio: '1 : 1',
    payoutMultiplier: 1,
    coveredCount: 18,
    winProbabilityPct: Number(((18 / TOTAL_EUROPEAN_POCKETS) * 100).toFixed(2)),
    howToPlace: 'Click "EVEN" or "ODD" on the bottom outside rail.',
    description:
      'Covers all 18 even or 18 odd numbers from 1 to 36. Note that single Zero (0) counts as neither even nor odd in roulette.',
    sampleBetId: 'out_even',
    sampleLabel: 'Try Even (1:1)',
    coveredNumbers: BET_CATALOG.out_even.numbers,
    highlightSpotIds: ['out_even', 'out_odd'],
  },
  {
    id: 'guide_highlow',
    name: 'Low (1–18) or High (19–36)',
    group: 'outside',
    payoutRatio: '1 : 1',
    payoutMultiplier: 1,
    coveredCount: 18,
    winProbabilityPct: Number(((18 / TOTAL_EUROPEAN_POCKETS) * 100).toFixed(2)),
    howToPlace: 'Click "1–18" (Manque) or "19–36" (Passe) on the bottom outside rail.',
    description:
      'Splits the 1–36 numbers into lower and upper halves. Covers 18 numbers and pays 1:1 profit.',
    sampleBetId: 'out_high',
    sampleLabel: 'Try High 19–36 (1:1)',
    coveredNumbers: BET_CATALOG.out_high.numbers,
    highlightSpotIds: ['out_high', 'out_low'],
  },
];

export const GUIDE_CALL_BETS: readonly GuideCallBetItem[] = CALL_BET_PRESETS.map((preset) => {
  const detailsById: Record<
    string,
    { frenchName: string; wheelArcDescription: string }
  > = {
    jeu_zero: {
      frenchName: 'Jeu Zéro (Zero Game)',
      wheelArcDescription:
        'Covers the 7 pockets closest to Green Zero on the cylinder (12, 35, 3, 26, 0, 32, 15) using 4 chips across Straight 0, Straight 26, Split 12/15, and Split 32/35.',
    },
    tiers: {
      frenchName: 'Tiers du Cylindre (Third of the Wheel)',
      wheelArcDescription:
        'Covers the 12 numbers on the opposite side of the wheel from Zero (between 27 and 33) using 6 clean Split bets: 5/8, 10/11, 13/16, 23/24, 27/30, and 33/36.',
    },
    orphelins: {
      frenchName: 'Les Orphelins (The Orphans)',
      wheelArcDescription:
        'Covers the two remaining wheel slices totaling 8 numbers that sit between Voisins and Tiers, using 5 chips (Straight 1 plus Splits 6/9, 14/17, 17/20, and 31/34).',
    },
    voisins: {
      frenchName: 'Voisins du Zéro (Neighbors of Zero)',
      wheelArcDescription:
        'The grand Monte Carlo sector bet covering the broad arc around Zero (from 22 clockwise to 25) using 7 strategic spots across Straights, Splits, and a Corner.',
    },
  };

  const info = detailsById[preset.id] || {
    frenchName: preset.name,
    wheelArcDescription: preset.subtitle,
  };

  return {
    id: preset.id,
    name: preset.name,
    frenchName: info.frenchName,
    chipsRequired: preset.betIds.length,
    coveredCount: preset.coveredNumbers.length,
    winProbabilityPct: Number(
      ((preset.coveredNumbers.length / TOTAL_EUROPEAN_POCKETS) * 100).toFixed(1)
    ),
    wheelArcDescription: info.wheelArcDescription,
    betIds: preset.betIds,
    coveredNumbers: preset.coveredNumbers,
  };
});

export const GUIDE_STRATEGIES: readonly GuideStrategyItem[] = [
  {
    id: 'martingale',
    name: 'Martingale (2x After Loss)',
    riskProfile: 'High',
    idealFor: 'Short sessions targeting consistent small wins on Red/Black or Odd/Even.',
    progressionRule:
      'Double your wager after every losing spin so the first win recovers all prior losses plus 1 base unit of profit. Reset to 1x base unit after any win.',
    exampleSequence: '$25 → $50 → $100 → $200 → Win resets to $25',
    cautionNote:
      'A 6- or 7-loss streak grows exponentially; use a modest base unit ($5–$25) relative to your bankroll.',
    highlightSpotIds: ['out_red', 'out_black'],
    coveredNumbers: BET_CATALOG.out_red.numbers,
  },
  {
    id: 'dalembert',
    name: "D'Alembert (+1 / -1 Linear Unit)",
    riskProfile: 'Moderate',
    idealFor: 'Methodical players who want smoother stake adjustments than Martingale.',
    progressionRule:
      'Add +1 base unit after a loss and subtract -1 base unit after a win (never dropping below 1 base unit).',
    exampleSequence: '$25 (Loss) → $50 (Loss) → $75 (Win) → $50 (Win) → $25',
    cautionNote:
      'Keeps drawdowns controlled while reaching net profit whenever wins equal losses.',
    highlightSpotIds: ['out_even', 'out_odd'],
    coveredNumbers: BET_CATALOG.out_even.numbers,
  },
  {
    id: 'fibonacci',
    name: 'Fibonacci Sequence Progression',
    riskProfile: 'Moderate',
    idealFor: 'Recovering losing streaks gradually using mathematical step intervals.',
    progressionRule:
      'Advance one step forward along the Fibonacci sequence (1, 1, 2, 3, 5, 8, 13, 21…) after a loss, and step back two positions after a win.',
    exampleSequence: '1x ($25) → 1x ($25) → 2x ($50) → 3x ($75) → 5x ($125)',
    cautionNote:
      'More forgiving than Martingale during extended cold streaks while still recovering two prior steps per win.',
    highlightSpotIds: ['out_low', 'out_high'],
    coveredNumbers: BET_CATALOG.out_low.numbers,
  },
  {
    id: 'paroli',
    name: 'Paroli (Reverse Martingale · 3-Win Ride)',
    riskProfile: 'Conservative',
    idealFor: 'Capitalizing on hot streaks while strictly capping downside risk to 1 base unit.',
    progressionRule:
      'Double your bet after each win up to 3 consecutive wins (1x → 2x → 4x), then lock in profit and reset to 1x. Any loss immediately resets to 1x.',
    exampleSequence: '$25 (Win) → $50 (Win) → $100 (Win) → Lock +$175 & Reset to $25',
    cautionNote:
      'Because you only increase stakes using house winnings, your own bankroll never risks more than 1 base unit per cycle.',
    highlightSpotIds: ['out_red', 'out_black', 'out_even', 'out_odd', 'out_low', 'out_high'],
    coveredNumbers: BET_CATALOG.out_red.numbers,
  },
];

export const GUIDE_SHORTCUTS: readonly GuideShortcutItem[] = [
  {
    keyLabel: '1 – 5',
    action: 'Select Chip Denomination ($1, $5, $25, $100, $500)',
    context: 'Betting phase',
  },
  {
    keyLabel: 'Left Click',
    action: 'Place selected chip on number, split border, corner, or outside spot',
    context: 'Betting felt',
  },
  {
    keyLabel: 'Right Click',
    action: 'Remove entire chip stack from that specific spot',
    context: 'Betting felt',
  },
  {
    keyLabel: 'Space',
    action: 'Launch Spin (activates Theatre Mode wheel spotlight)',
    context: 'When at least 1 chip is wagered',
  },
  {
    keyLabel: 'R / D / Z',
    action: 'Rebet previous round [R] · Double current bets [D] · Undo last chip [Z]',
    context: 'Betting phase',
  },
  {
    keyLabel: 'F',
    action: 'Toggle Fast Spin mode (1.5s turbo wheel spin)',
    context: 'Anytime',
  },
  {
    keyLabel: 'I / G / S / P',
    action: 'Spin Insights [I] · How to Play Guide [G] · Audio Settings [S] · Rules [P]',
    context: 'Top Rail panels',
  },
];

/**
 * Resolves the exact board highlight payload (spotIds + covered numbers) for any rule in the guide.
 */
export function resolveGuideRuleHighlight(ruleId: string): GuideBoardHighlight | null {
  const betItem = GUIDE_BET_ITEMS.find((b) => b.id === ruleId);
  if (betItem) {
    return {
      ruleId: betItem.id,
      title: betItem.name,
      payoutRatio: betItem.payoutRatio,
      spotIds: betItem.highlightSpotIds,
      numbers: betItem.coveredNumbers,
    };
  }

  const callBet = GUIDE_CALL_BETS.find((c) => c.id === ruleId);
  if (callBet) {
    return {
      ruleId: callBet.id,
      title: callBet.frenchName,
      payoutRatio: `${callBet.chipsRequired} Chips · ${callBet.coveredCount} Numbers`,
      spotIds: callBet.betIds,
      numbers: callBet.coveredNumbers,
    };
  }

  const strategy = GUIDE_STRATEGIES.find((s) => s.id === ruleId);
  if (strategy) {
    return {
      ruleId: strategy.id,
      title: `${strategy.name} Target Area`,
      payoutRatio: '1 : 1 Even Money',
      spotIds: strategy.highlightSpotIds,
      numbers: strategy.coveredNumbers,
    };
  }

  const step = GUIDE_GAMEPLAY_STEPS.find((st) => `step_${st.stepNumber}` === ruleId);
  if (step && step.highlight) {
    return step.highlight;
  }

  return null;
}

/**
 * Pure calculator for the interactive Payout Simulator inside the How to Play Guide.
 */
export function simulateGuideBetPayout(
  guideBetId: string,
  chipStake: number
): PayoutSimulationResult {
  const safeStake = Math.max(1, Math.round(chipStake));
  const found =
    GUIDE_BET_ITEMS.find((item) => item.id === guideBetId) ?? GUIDE_BET_ITEMS[0];

  const profitIfWin = safeStake * found.payoutMultiplier;
  const totalReturnIfWin = safeStake + profitIfWin;

  return {
    betName: found.name,
    payoutRatio: found.payoutRatio,
    chipStake: safeStake,
    profitIfWin,
    totalReturnIfWin,
    winProbabilityPct: found.winProbabilityPct,
    coveredCount: found.coveredCount,
  };
}

/**
 * Formats a concise human-readable payout summary line for unit tests and UI badges.
 */
export function formatPayoutSimulationSummary(result: PayoutSimulationResult): string {
  return `${formatCurrency(result.chipStake)} wagered at ${result.payoutRatio} pays +${formatCurrency(
    result.profitIfWin
  )} profit (${formatCurrency(result.totalReturnIfWin)} total return)`;
}
