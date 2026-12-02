export type NumberColor = 'green' | 'red' | 'black';

export type BetCategory =
  | 'straight'
  | 'split'
  | 'corner'
  | 'column'
  | 'dozen'
  | 'outside';

export interface BetDefinition {
  id: string;
  label: string;
  shortLabel: string;
  category: BetCategory;
  /** Profit multiplier (e.g. 35 means 35:1 profit, returning 36x total stake) */
  payout: number;
  numbers: readonly number[];
}

export interface BetStackAction {
  type: 'single' | 'batch';
  entries: Array<{ betId: string; amount: number }>;
}

export interface WinningSpotPayout {
  betId: string;
  label: string;
  stake: number;
  profit: number;
  /** Total dollar return earned on this chip stack (stake + profit) */
  totalReturn: number;
}

export interface SpinRecord {
  id: number;
  winningNumber: number;
  color: NumberColor;
  totalBet: number;
  totalReturn: number;
  netProfit: number;
  /** Player bankroll balance immediately after this spin resolved */
  balanceAfter?: number;
  winningBetIds: string[];
  winningPayouts: WinningSpotPayout[];
}

export interface RouletteState {
  balance: number;
  startingBalance: number;
  activeBets: Record<string, number>;
  betHistoryStack: BetStackAction[];
  lastRoundBets: Record<string, number>;
  spinHistory: SpinRecord[];
  /** Full uncapped chronological list of every winning number in the session (newest first) */
  allSpinNumbers: number[];
  lastResult: SpinRecord | null;
  totalSpins: number;
  totalWagered: number;
  totalReturned: number;
  biggestWin: number;
}

export interface BetActionResult {
  state: RouletteState;
  changed: boolean;
  notice?: {
    title: string;
    detail: string;
    tone: 'neutral' | 'warning' | 'win';
  };
}

/** Authentic European single-zero wheel sequence (clockwise from 0) */
export const WHEEL_NUMBERS: readonly number[] = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

export const RED_NUMBERS = new Set<number>([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export const CHIP_DENOMINATIONS = [1, 5, 25, 100, 500] as const;
export type ChipDenomination = (typeof CHIP_DENOMINATIONS)[number];

export const STARTING_BANKROLL_OPTIONS = [1000, 5000, 10000] as const;

export function getNumberColor(num: number): NumberColor {
  if (num === 0) return 'green';
  return RED_NUMBERS.has(num) ? 'red' : 'black';
}

export function getColorLabel(color: NumberColor): string {
  if (color === 'green') return 'Green';
  return color === 'red' ? 'Red' : 'Black';
}

/**
 * Generates the complete European Roulette bet catalog:
 * - Straight Up (0..36): 35:1
 * - Horizontal Splits (adjacent columns in same row): 17:1
 * - Vertical Splits (adjacent rows in same column): 17:1
 * - Corners (4-number intersections): 8:1
 * - Columns (2:1)
 * - Dozens (2:1)
 * - Outside Even-Money (1:1)
 */
function buildBetCatalog(): Record<string, BetDefinition> {
  const catalog: Record<string, BetDefinition> = {};

  // Straight 0..36
  for (let n = 0; n <= 36; n++) {
    catalog[`num_${n}`] = {
      id: `num_${n}`,
      label: `Straight ${n}`,
      shortLabel: `${n}`,
      category: 'straight',
      payout: 35,
      numbers: [n],
    };
  }

  // Horizontal Splits (between col c and c+1 on same row)
  // Grid rows: row 0 = 3,6..36; row 1 = 2,5..35; row 2 = 1,4..34
  for (let col = 0; col < 11; col++) {
    for (let row = 0; row < 3; row++) {
      const left = col * 3 + (3 - row);
      const right = (col + 1) * 3 + (3 - row);
      const id = `split_${left}_${right}`;
      catalog[id] = {
        id,
        label: `Split ${left}/${right}`,
        shortLabel: `${left}/${right}`,
        category: 'split',
        payout: 17,
        numbers: [left, right],
      };
    }
  }

  // Vertical Splits (between row r and r+1 in same column)
  for (let col = 0; col < 12; col++) {
    const n3 = col * 3 + 3;
    const n2 = col * 3 + 2;
    const n1 = col * 3 + 1;

    const idTop = `split_${n2}_${n3}`;
    catalog[idTop] = {
      id: idTop,
      label: `Split ${n2}/${n3}`,
      shortLabel: `${n2}/${n3}`,
      category: 'split',
      payout: 17,
      numbers: [n2, n3],
    };

    const idBot = `split_${n1}_${n2}`;
    catalog[idBot] = {
      id: idBot,
      label: `Split ${n1}/${n2}`,
      shortLabel: `${n1}/${n2}`,
      category: 'split',
      payout: 17,
      numbers: [n1, n2],
    };
  }

  // Corners (4-number intersections between col c & c+1, and row 0/1 or 1/2)
  for (let col = 0; col < 11; col++) {
    // Upper corner: (col*3+2, col*3+3, (col+1)*3+2, (col+1)*3+3)
    const u1 = col * 3 + 2;
    const u2 = col * 3 + 3;
    const u3 = (col + 1) * 3 + 2;
    const u4 = (col + 1) * 3 + 3;
    const upperId = `corner_${u1}_${u2}_${u3}_${u4}`;
    catalog[upperId] = {
      id: upperId,
      label: `Corner ${u1}/${u2}/${u3}/${u4}`,
      shortLabel: `${u1}-${u4}`,
      category: 'corner',
      payout: 8,
      numbers: [u1, u2, u3, u4],
    };

    // Lower corner: (col*3+1, col*3+2, (col+1)*3+1, (col+1)*3+2)
    const l1 = col * 3 + 1;
    const l2 = col * 3 + 2;
    const l3 = (col + 1) * 3 + 1;
    const l4 = (col + 1) * 3 + 2;
    const lowerId = `corner_${l1}_${l2}_${l3}_${l4}`;
    catalog[lowerId] = {
      id: lowerId,
      label: `Corner ${l1}/${l2}/${l3}/${l4}`,
      shortLabel: `${l1}-${l4}`,
      category: 'corner',
      payout: 8,
      numbers: [l1, l2, l3, l4],
    };
  }

  // Columns (2:1)
  for (let row = 0; row < 3; row++) {
    const colIndex = 3 - row; // 3 = top (3,6..36), 2 = mid (2,5..35), 1 = bot (1,4..34)
    const nums: number[] = [];
    for (let c = 0; c < 12; c++) {
      nums.push(c * 3 + colIndex);
    }
    catalog[`col_${colIndex}`] = {
      id: `col_${colIndex}`,
      label: `Column ${colIndex}`,
      shortLabel: '2:1',
      category: 'column',
      payout: 2,
      numbers: nums,
    };
  }

  // Dozens (2:1)
  catalog.doz_1 = {
    id: 'doz_1',
    label: '1st 12 (1–12)',
    shortLabel: '1st 12',
    category: 'dozen',
    payout: 2,
    numbers: Array.from({ length: 12 }, (_, i) => i + 1),
  };
  catalog.doz_2 = {
    id: 'doz_2',
    label: '2nd 12 (13–24)',
    shortLabel: '2nd 12',
    category: 'dozen',
    payout: 2,
    numbers: Array.from({ length: 12 }, (_, i) => i + 13),
  };
  catalog.doz_3 = {
    id: 'doz_3',
    label: '3rd 12 (25–36)',
    shortLabel: '3rd 12',
    category: 'dozen',
    payout: 2,
    numbers: Array.from({ length: 12 }, (_, i) => i + 25),
  };

  // Even-money outside bets (1:1)
  const oneTo36 = Array.from({ length: 36 }, (_, i) => i + 1);
  catalog.out_low = {
    id: 'out_low',
    label: 'Low (1–18)',
    shortLabel: '1–18',
    category: 'outside',
    payout: 1,
    numbers: oneTo36.filter((n) => n <= 18),
  };
  catalog.out_even = {
    id: 'out_even',
    label: 'Even',
    shortLabel: 'EVEN',
    category: 'outside',
    payout: 1,
    numbers: oneTo36.filter((n) => n % 2 === 0),
  };
  catalog.out_red = {
    id: 'out_red',
    label: 'Red',
    shortLabel: 'RED',
    category: 'outside',
    payout: 1,
    numbers: oneTo36.filter((n) => RED_NUMBERS.has(n)),
  };
  catalog.out_black = {
    id: 'out_black',
    label: 'Black',
    shortLabel: 'BLACK',
    category: 'outside',
    payout: 1,
    numbers: oneTo36.filter((n) => !RED_NUMBERS.has(n)),
  };
  catalog.out_odd = {
    id: 'out_odd',
    label: 'Odd',
    shortLabel: 'ODD',
    category: 'outside',
    payout: 1,
    numbers: oneTo36.filter((n) => n % 2 !== 0),
  };
  catalog.out_high = {
    id: 'out_high',
    label: 'High (19–36)',
    shortLabel: '19–36',
    category: 'outside',
    payout: 1,
    numbers: oneTo36.filter((n) => n >= 19),
  };

  return catalog;
}

export const BET_CATALOG: Readonly<Record<string, BetDefinition>> = buildBetCatalog();

export interface CallBetPreset {
  id: string;
  name: string;
  subtitle: string;
  betIds: string[];
  coveredNumbers: number[];
}

/** Authentic French Call Bet quick presets (each places 1 selected chip per constituent spot) */
export const CALL_BET_PRESETS: readonly CallBetPreset[] = [
  {
    id: 'jeu_zero',
    name: 'Zero Spiel',
    subtitle: '4 chips near 0',
    betIds: ['num_0', 'split_12_15', 'num_26', 'split_32_35'],
    coveredNumbers: [0, 12, 15, 26, 32, 35],
  },
  {
    id: 'tiers',
    name: 'Tiers',
    subtitle: '6 splits · 12 nums',
    betIds: [
      'split_5_8',
      'split_10_11',
      'split_13_16',
      'split_23_24',
      'split_27_30',
      'split_33_36',
    ],
    coveredNumbers: [5, 8, 10, 11, 13, 16, 23, 24, 27, 30, 33, 36],
  },
  {
    id: 'orphelins',
    name: 'Orphelins',
    subtitle: '5 chips · 8 nums',
    betIds: ['num_1', 'split_6_9', 'split_14_17', 'split_17_20', 'split_31_34'],
    coveredNumbers: [1, 6, 9, 14, 17, 20, 31, 34],
  },
  {
    id: 'voisins',
    name: 'Voisins',
    subtitle: '7 spots · 17 nums',
    betIds: [
      'num_0',
      'split_4_7',
      'split_12_15',
      'split_18_21',
      'split_19_22',
      'corner_25_26_28_29',
      'split_32_35',
    ],
    coveredNumbers: [0, 4, 7, 12, 15, 18, 19, 21, 22, 25, 26, 28, 29, 32, 35],
  },
];

export function createInitialState(startingBalance = 1000): RouletteState {
  return {
    balance: startingBalance,
    startingBalance,
    activeBets: {},
    betHistoryStack: [],
    lastRoundBets: {},
    spinHistory: [],
    allSpinNumbers: [],
    lastResult: null,
    totalSpins: 0,
    totalWagered: 0,
    totalReturned: 0,
    biggestWin: 0,
  };
}

export function getTotalBet(activeBets: Record<string, number>): number {
  return Object.values(activeBets).reduce((sum, amt) => sum + amt, 0);
}

export function getPotentialMaxPayout(activeBets: Record<string, number>): number {
  let maxReturn = 0;
  for (let n = 0; n <= 36; n++) {
    let returnForNumber = 0;
    for (const [betId, amount] of Object.entries(activeBets)) {
      const def = BET_CATALOG[betId];
      if (def && def.numbers.includes(n)) {
        returnForNumber += amount * (def.payout + 1);
      }
    }
    if (returnForNumber > maxReturn) {
      maxReturn = returnForNumber;
    }
  }
  return maxReturn;
}

export function formatCurrency(amount: number): string {
  return `$${Math.round(amount).toLocaleString('en-US')}`;
}

export function formatChipLabel(amount: number): string {
  if (amount >= 1000) {
    const k = amount / 1000;
    return Number.isInteger(k) ? `${k}K` : `${k.toFixed(1)}K`;
  }
  return `${amount}`;
}

export function placeBet(
  state: RouletteState,
  betId: string,
  requestedAmount: number
): BetActionResult {
  if (!BET_CATALOG[betId] || requestedAmount <= 0) {
    return { state, changed: false };
  }

  if (state.balance <= 0) {
    return {
      state,
      changed: false,
      notice: {
        title: 'Insufficient simulated funds',
        detail: 'Use Refill +$1,000 in the top rail to top up your bankroll.',
        tone: 'warning',
      },
    };
  }

  const amount = Math.min(requestedAmount, state.balance);
  const nextBets = {
    ...state.activeBets,
    [betId]: (state.activeBets[betId] || 0) + amount,
  };

  return {
    changed: true,
    state: {
      ...state,
      balance: state.balance - amount,
      activeBets: nextBets,
      betHistoryStack: [
        ...state.betHistoryStack,
        { type: 'single', entries: [{ betId, amount }] },
      ],
    },
  };
}

export function placeBatchBets(
  state: RouletteState,
  betIds: string[],
  chipAmount: number
): BetActionResult {
  const validIds = betIds.filter((id) => Boolean(BET_CATALOG[id]));
  if (validIds.length === 0 || chipAmount <= 0) {
    return { state, changed: false };
  }

  const totalCost = validIds.length * chipAmount;
  if (state.balance < totalCost) {
    return {
      state,
      changed: false,
      notice: {
        title: `Need ${formatCurrency(totalCost)} for this call bet`,
        detail: 'Select a smaller chip or refill your simulated bankroll.',
        tone: 'warning',
      },
    };
  }

  const nextBets = { ...state.activeBets };
  const entries: Array<{ betId: string; amount: number }> = [];
  for (const betId of validIds) {
    nextBets[betId] = (nextBets[betId] || 0) + chipAmount;
    entries.push({ betId, amount: chipAmount });
  }

  return {
    changed: true,
    state: {
      ...state,
      balance: state.balance - totalCost,
      activeBets: nextBets,
      betHistoryStack: [...state.betHistoryStack, { type: 'batch', entries }],
    },
  };
}

export function removeSpotBet(state: RouletteState, betId: string): BetActionResult {
  const existing = state.activeBets[betId];
  if (!existing) {
    return { state, changed: false };
  }

  const nextBets = { ...state.activeBets };
  delete nextBets[betId];

  // Prune removed betId from undo stack entries
  const nextStack = state.betHistoryStack
    .map((action) => ({
      ...action,
      entries: action.entries.filter((e) => e.betId !== betId),
    }))
    .filter((action) => action.entries.length > 0);

  return {
    changed: true,
    state: {
      ...state,
      balance: state.balance + existing,
      activeBets: nextBets,
      betHistoryStack: nextStack,
    },
  };
}

export function undoLastBet(state: RouletteState): BetActionResult {
  if (state.betHistoryStack.length === 0) {
    return { state, changed: false };
  }

  const lastAction = state.betHistoryStack[state.betHistoryStack.length - 1];
  const nextBets = { ...state.activeBets };
  let refunded = 0;

  for (const entry of lastAction.entries) {
    const current = nextBets[entry.betId] || 0;
    const toRefund = Math.min(current, entry.amount);
    refunded += toRefund;
    const remaining = current - toRefund;
    if (remaining <= 0) {
      delete nextBets[entry.betId];
    } else {
      nextBets[entry.betId] = remaining;
    }
  }

  return {
    changed: refunded > 0,
    state: {
      ...state,
      balance: state.balance + refunded,
      activeBets: nextBets,
      betHistoryStack: state.betHistoryStack.slice(0, -1),
    },
  };
}

export function clearBets(state: RouletteState): BetActionResult {
  const total = getTotalBet(state.activeBets);
  if (total === 0) {
    return { state, changed: false };
  }

  return {
    changed: true,
    state: {
      ...state,
      balance: state.balance + total,
      activeBets: {},
      betHistoryStack: [],
    },
  };
}

export function doubleBets(state: RouletteState): BetActionResult {
  const total = getTotalBet(state.activeBets);
  if (total === 0) {
    return { state, changed: false };
  }

  if (state.balance < total) {
    return {
      state,
      changed: false,
      notice: {
        title: 'Insufficient funds to double',
        detail: `You need ${formatCurrency(total)} more to double your current bets.`,
        tone: 'warning',
      },
    };
  }

  const nextBets = { ...state.activeBets };
  const entries: Array<{ betId: string; amount: number }> = [];
  for (const [betId, amount] of Object.entries(state.activeBets)) {
    nextBets[betId] = amount * 2;
    entries.push({ betId, amount });
  }

  return {
    changed: true,
    state: {
      ...state,
      balance: state.balance - total,
      activeBets: nextBets,
      betHistoryStack: [...state.betHistoryStack, { type: 'batch', entries }],
    },
  };
}

export function rebetLastRound(state: RouletteState): BetActionResult {
  const lastEntries = Object.entries(state.lastRoundBets);
  if (lastEntries.length === 0) {
    return { state, changed: false };
  }

  const currentRefund = getTotalBet(state.activeBets);
  const available = state.balance + currentRefund;
  const needed = getTotalBet(state.lastRoundBets);

  if (available < needed) {
    return {
      state,
      changed: false,
      notice: {
        title: 'Insufficient funds to rebet',
        detail: `Previous wager requires ${formatCurrency(needed)}. Refill to continue.`,
        tone: 'warning',
      },
    };
  }

  const nextBets: Record<string, number> = {};
  const entries: Array<{ betId: string; amount: number }> = [];
  for (const [betId, amount] of lastEntries) {
    nextBets[betId] = amount;
    entries.push({ betId, amount });
  }

  return {
    changed: true,
    state: {
      ...state,
      balance: available - needed,
      activeBets: nextBets,
      betHistoryStack: [{ type: 'batch', entries }],
    },
  };
}

export function refillBalance(state: RouletteState, amount = 1000): BetActionResult {
  if (amount <= 0) return { state, changed: false };
  return {
    changed: true,
    state: {
      ...state,
      balance: state.balance + amount,
    },
    notice: {
      title: `Added ${formatCurrency(amount)} simulated funds`,
      detail: 'Your bankroll has been topped up.',
      tone: 'neutral',
    },
  };
}

export function resolveSpin(
  state: RouletteState,
  winningNumber: number
): { state: RouletteState; record: SpinRecord } {
  const totalBet = getTotalBet(state.activeBets);
  let totalReturn = 0;
  const winningBetIds: string[] = [];
  const winningPayouts: WinningSpotPayout[] = [];

  for (const [betId, amount] of Object.entries(state.activeBets)) {
    const def = BET_CATALOG[betId];
    if (def && def.numbers.includes(winningNumber)) {
      const profit = amount * def.payout;
      const spotReturn = amount + profit;
      totalReturn += spotReturn;
      winningBetIds.push(betId);
      winningPayouts.push({
        betId,
        label: def.label,
        stake: amount,
        profit,
        totalReturn: spotReturn,
      });
    }
  }

  const netProfit = totalReturn - totalBet;
  const nextBalance = state.balance + totalReturn;
  const record: SpinRecord = {
    id: state.totalSpins + 1,
    winningNumber,
    color: getNumberColor(winningNumber),
    totalBet,
    totalReturn,
    netProfit,
    balanceAfter: nextBalance,
    winningBetIds,
    winningPayouts,
  };

  const nextHistory = [record, ...state.spinHistory].slice(0, 24);

  return {
    record,
    state: {
      ...state,
      balance: nextBalance,
      lastRoundBets: totalBet > 0 ? { ...state.activeBets } : state.lastRoundBets,
      activeBets: {},
      betHistoryStack: [],
      spinHistory: nextHistory,
      allSpinNumbers: [winningNumber, ...state.allSpinNumbers],
      lastResult: record,
      totalSpins: state.totalSpins + 1,
      totalWagered: state.totalWagered + totalBet,
      totalReturned: state.totalReturned + totalReturn,
      biggestWin: Math.max(state.biggestWin, totalReturn),
    },
  };
}

export function pickRandomWinningNumber(rng: () => number = Math.random): number {
  const idx = Math.floor(rng() * WHEEL_NUMBERS.length);
  return WHEEL_NUMBERS[Math.max(0, Math.min(WHEEL_NUMBERS.length - 1, idx))];
}

export function getSessionColorStats(history: SpinRecord[]): {
  red: number;
  black: number;
  green: number;
} {
  let red = 0;
  let black = 0;
  let green = 0;
  for (const r of history) {
    if (r.color === 'red') red++;
    else if (r.color === 'black') black++;
    else green++;
  }
  return { red, black, green };
}
