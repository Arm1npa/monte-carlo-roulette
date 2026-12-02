import {
  NumberColor,
  RouletteState,
  getTotalBet,
} from './rouletteEngine';

export interface BankrollDataPoint {
  /** Chronological step index (0 = Start, 1..N = spins/refills) */
  step: number;
  /** Short X-axis label ("Start", "#1", "#2", "Refill") */
  label: string;
  /** Full descriptive label for tooltip header ("Initial Bankroll", "Spin #1", "Bankroll Refill") */
  title: string;
  /** Player's bankroll balance at this point */
  balance: number;
  /** Difference vs initial startingBalance */
  deltaFromStart: number;
  /** Net change at this step (e.g., +$25, -$25, +$1,000) */
  netChange: number;
  winningNumber: number | null;
  color: NumberColor | null;
  totalBet: number;
  totalReturn: number;
  eventType: 'start' | 'spin' | 'refill';
}

export interface BankrollTrendSummary {
  points: BankrollDataPoint[];
  startingBalance: number;
  /** Player's current total equity (available balance + any unspun chips currently on felt) */
  currentBalance: number;
  /** Change in total balance vs initial startingBalance */
  netSessionDelta: number;
  /** Percentage change vs initial startingBalance */
  netSessionDeltaPct: number;
  /** Pure betting profit/loss across all resolved spins (totalReturned - totalWagered) */
  netBettingProfit: number;
  peakBalance: number;
  lowestBalance: number;
  trackedSpins: number;
  winningSpins: number;
  losingSpins: number;
  pushSpins: number;
  winRatePct: number;
  trendTone: 'positive' | 'negative' | 'neutral';
  yDomain: [number, number];
}

function computeYDomain(
  minVal: number,
  maxVal: number,
  baseline: number
): [number, number] {
  const low = Math.min(minVal, baseline);
  const high = Math.max(maxVal, baseline);
  const span = Math.max(100, high - low);
  const pad = Math.ceil((span * 0.18) / 25) * 25;
  const domainMin = Math.max(0, Math.floor((low - pad) / 25) * 25);
  const domainMax = Math.ceil((high + pad) / 25) * 25;
  return [domainMin, Math.max(domainMin + 100, domainMax)];
}

/**
 * Builds the chronological bankroll trajectory and session performance metrics
 * from `RouletteState` for the Recharts BankrollChart component.
 */
export function buildBankrollTrendSeries(
  state: Pick<
    RouletteState,
    | 'balance'
    | 'startingBalance'
    | 'activeBets'
    | 'spinHistory'
    | 'totalSpins'
    | 'totalWagered'
    | 'totalReturned'
  >
): BankrollTrendSummary {
  const startingBalance =
    Number.isFinite(state.startingBalance) && state.startingBalance > 0
      ? Math.round(state.startingBalance)
      : 1000;

  const activeOnFelt = getTotalBet(state.activeBets || {});
  const currentBalance = Math.max(0, Math.round(state.balance + activeOnFelt));

  // spinHistory is stored newest-first; reverse for chronological order (oldest -> newest)
  const chronologicalSpins = [...state.spinHistory].reverse();
  const n = chronologicalSpins.length;

  // Determine exact balance after each spin in chronologicalSpins
  const spinBalances = new Array<number>(n).fill(0);
  if (n > 0) {
    // Walk backward so legacy SpinRecords without balanceAfter are reconstructed accurately
    let runningNextBalance = currentBalance;
    for (let i = n - 1; i >= 0; i--) {
      const rec = chronologicalSpins[i];
      if (
        typeof rec.balanceAfter === 'number' &&
        Number.isFinite(rec.balanceAfter) &&
        rec.balanceAfter >= 0
      ) {
        spinBalances[i] = Math.round(rec.balanceAfter);
        runningNextBalance = Math.max(0, spinBalances[i] - rec.netProfit);
      } else {
        spinBalances[i] = Math.max(0, Math.round(runningNextBalance));
        runningNextBalance = Math.max(0, runningNextBalance - rec.netProfit);
      }
    }
  }

  const points: BankrollDataPoint[] = [
    {
      step: 0,
      label: 'Start',
      title: 'Initial Bankroll',
      balance: startingBalance,
      deltaFromStart: 0,
      netChange: 0,
      winningNumber: null,
      color: null,
      totalBet: 0,
      totalReturn: 0,
      eventType: 'start',
    },
  ];

  let winningSpins = 0;
  let losingSpins = 0;
  let pushSpins = 0;

  for (let i = 0; i < n; i++) {
    const rec = chronologicalSpins[i];
    const bal = spinBalances[i];
    if (rec.netProfit > 0) {
      winningSpins += 1;
    } else if (rec.netProfit < 0) {
      losingSpins += 1;
    } else if (rec.totalBet > 0) {
      pushSpins += 1;
    }

    points.push({
      step: points.length,
      label: `#${rec.id}`,
      title: `Spin #${rec.id}`,
      balance: bal,
      deltaFromStart: bal - startingBalance,
      netChange: rec.netProfit,
      winningNumber: rec.winningNumber,
      color: rec.color,
      totalBet: rec.totalBet,
      totalReturn: rec.totalReturn,
      eventType: 'spin',
    });
  }

  // If the player topped up / refilled after the last recorded point, append the current balance point
  const lastPoint = points[points.length - 1];
  if (lastPoint.balance !== currentBalance) {
    const diff = currentBalance - lastPoint.balance;
    points.push({
      step: points.length,
      label: 'Now',
      title: diff > 0 ? 'Bankroll Refill' : 'Current Balance',
      balance: currentBalance,
      deltaFromStart: currentBalance - startingBalance,
      netChange: diff,
      winningNumber: null,
      color: null,
      totalBet: 0,
      totalReturn: 0,
      eventType: 'refill',
    });
  }

  let peakBalance = startingBalance;
  let lowestBalance = startingBalance;
  for (const pt of points) {
    if (pt.balance > peakBalance) peakBalance = pt.balance;
    if (pt.balance < lowestBalance) lowestBalance = pt.balance;
  }

  const netSessionDelta = currentBalance - startingBalance;
  const netSessionDeltaPct =
    startingBalance > 0 ? (netSessionDelta / startingBalance) * 100 : 0;
  const netBettingProfit = Math.round(
    (state.totalReturned || 0) - (state.totalWagered || 0)
  );
  const trackedSpins = n;
  const winRatePct =
    trackedSpins > 0 ? (winningSpins / trackedSpins) * 100 : 0;

  const trendTone: 'positive' | 'negative' | 'neutral' =
    netSessionDelta > 0
      ? 'positive'
      : netSessionDelta < 0
      ? 'negative'
      : 'neutral';

  const yDomain = computeYDomain(lowestBalance, peakBalance, startingBalance);

  return {
    points,
    startingBalance,
    currentBalance,
    netSessionDelta,
    netSessionDeltaPct,
    netBettingProfit,
    peakBalance,
    lowestBalance,
    trackedSpins,
    winningSpins,
    losingSpins,
    pushSpins,
    winRatePct,
    trendTone,
    yDomain,
  };
}
