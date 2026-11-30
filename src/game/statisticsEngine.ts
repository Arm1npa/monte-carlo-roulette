import { NumberColor, WHEEL_NUMBERS, getNumberColor } from './rouletteEngine';

export type StatsSortMode = 'numeric' | 'frequency_desc' | 'frequency_asc' | 'wheel';
export type StatsFilterMode = 'all' | 'red' | 'black' | 'even' | 'odd' | 'zero';

export interface NumberStat {
  number: number;
  color: NumberColor;
  parity: 'even' | 'odd' | 'zero';
  count: number;
  /** Appearance percentage in range [0, 100] */
  percentage: number;
  /** Percentage-point delta vs expected European uniform 1/37 (2.7027%) */
  deltaFromExpectedPct: number;
  /** Number of spins since last seen; null if never seen yet */
  spinsSinceSeen: number | null;
}

export interface SessionStatistics {
  totalSpins: number;
  uniquePocketsHit: number;
  expectedPerNumberPct: number;
  expectedEvenMoneyPct: number;
  /** All 37 numbers (0..36) in numeric order */
  numbers: NumberStat[];
  /** Top 5 most frequent numbers (only numbers that appeared at least once) */
  hotNumbers: NumberStat[];
  /** Bottom 5 least frequent / longest drought numbers */
  coldNumbers: NumberStat[];
  redCount: number;
  blackCount: number;
  greenCount: number;
  redPercent: number;
  blackPercent: number;
  greenPercent: number;
  evenCount: number;
  oddCount: number;
  evenPercent: number;
  oddPercent: number;
  lowCount: number;
  highCount: number;
  lowPercent: number;
  highPercent: number;
}

const EXPECTED_SINGLE_PCT = 100 / 37;
const EXPECTED_OUTSIDE_PCT = (18 / 37) * 100;
const WHEEL_ORDER_MAP = new Map<number, number>(
  WHEEL_NUMBERS.map((n, idx) => [n, idx])
);

/**
 * Computes full-session appearance percentages for all 37 European roulette numbers,
 * plus Hot/Cold rankings and complete color (Red/Black/Zero), parity (Odd/Even),
 * and range (Low/High) counts and ratios across the entire gaming session.
 * Expects `allSpinNumbers` ordered newest-first (index 0 = most recent spin).
 */
export function computeSessionStatistics(allSpinNumbers: readonly number[]): SessionStatistics {
  const totalSpins = allSpinNumbers.length;
  const counts = new Array<number>(37).fill(0);
  const lastSeenIndex = new Array<number | null>(37).fill(null);

  for (let i = 0; i < totalSpins; i++) {
    const n = allSpinNumbers[i];
    if (Number.isInteger(n) && n >= 0 && n <= 36) {
      counts[n] += 1;
      if (lastSeenIndex[n] === null) {
        lastSeenIndex[n] = i;
      }
    }
  }

  const numbers: NumberStat[] = [];
  let uniquePocketsHit = 0;
  let redCount = 0;
  let blackCount = 0;
  let greenCount = 0;
  let evenCount = 0;
  let oddCount = 0;
  let lowCount = 0;
  let highCount = 0;

  for (let n = 0; n <= 36; n++) {
    const count = counts[n];
    if (count > 0) uniquePocketsHit += 1;

    const color = getNumberColor(n);
    const parity: 'even' | 'odd' | 'zero' =
      n === 0 ? 'zero' : n % 2 === 0 ? 'even' : 'odd';
    const percentage = totalSpins > 0 ? (count / totalSpins) * 100 : 0;
    const deltaFromExpectedPct =
      totalSpins > 0 ? percentage - EXPECTED_SINGLE_PCT : 0;

    if (color === 'red') redCount += count;
    else if (color === 'black') blackCount += count;
    else greenCount += count;

    if (n > 0) {
      if (n % 2 === 0) evenCount += count;
      else oddCount += count;

      if (n <= 18) lowCount += count;
      else highCount += count;
    }

    numbers.push({
      number: n,
      color,
      parity,
      count,
      percentage,
      deltaFromExpectedPct,
      spinsSinceSeen: lastSeenIndex[n],
    });
  }

  // Hot numbers: highest hit count first, tie-broken by most recently seen, then numeric order
  const hotNumbers =
    totalSpins === 0
      ? []
      : [...numbers]
          .filter((item) => item.count > 0)
          .sort((a, b) => {
            if (b.count !== a.count) return b.count - a.count;
            const aSeen = a.spinsSinceSeen ?? Number.MAX_SAFE_INTEGER;
            const bSeen = b.spinsSinceSeen ?? Number.MAX_SAFE_INTEGER;
            if (aSeen !== bSeen) return aSeen - bSeen;
            return a.number - b.number;
          })
          .slice(0, 5);

  // Cold numbers: lowest hit count first, tie-broken by longest drought (never seen first), then numeric
  const coldNumbers =
    totalSpins === 0
      ? []
      : [...numbers]
          .sort((a, b) => {
            if (a.count !== b.count) return a.count - b.count;
            const aDrought = a.spinsSinceSeen ?? Number.MAX_SAFE_INTEGER;
            const bDrought = b.spinsSinceSeen ?? Number.MAX_SAFE_INTEGER;
            if (bDrought !== aDrought) return bDrought - aDrought;
            return a.number - b.number;
          })
          .slice(0, 5);

  const pct = (c: number) => (totalSpins > 0 ? (c / totalSpins) * 100 : 0);

  return {
    totalSpins,
    uniquePocketsHit,
    expectedPerNumberPct: EXPECTED_SINGLE_PCT,
    expectedEvenMoneyPct: EXPECTED_OUTSIDE_PCT,
    numbers,
    hotNumbers,
    coldNumbers,
    redCount,
    blackCount,
    greenCount,
    redPercent: pct(redCount),
    blackPercent: pct(blackCount),
    greenPercent: pct(greenCount),
    evenCount,
    oddCount,
    evenPercent: pct(evenCount),
    oddPercent: pct(oddCount),
    lowCount,
    highCount,
    lowPercent: pct(lowCount),
    highPercent: pct(highCount),
  };
}

/**
 * Filters and sorts the 37 number stats for the detailed Statistics Dashboard modal.
 */
export function filterAndSortNumberStats(
  numbers: readonly NumberStat[],
  filter: StatsFilterMode,
  sort: StatsSortMode
): NumberStat[] {
  const filtered = numbers.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'red') return item.color === 'red';
    if (filter === 'black') return item.color === 'black';
    if (filter === 'zero') return item.number === 0;
    if (filter === 'even') return item.parity === 'even';
    if (filter === 'odd') return item.parity === 'odd';
    return true;
  });

  const copy = [...filtered];
  if (sort === 'numeric') {
    return copy.sort((a, b) => a.number - b.number);
  }
  if (sort === 'wheel') {
    return copy.sort(
      (a, b) => (WHEEL_ORDER_MAP.get(a.number) ?? 99) - (WHEEL_ORDER_MAP.get(b.number) ?? 99)
    );
  }
  if (sort === 'frequency_asc') {
    return copy.sort((a, b) => {
      if (a.count !== b.count) return a.count - b.count;
      const aDrought = a.spinsSinceSeen ?? Number.MAX_SAFE_INTEGER;
      const bDrought = b.spinsSinceSeen ?? Number.MAX_SAFE_INTEGER;
      if (bDrought !== aDrought) return bDrought - aDrought;
      return a.number - b.number;
    });
  }
  // 'frequency_desc'
  return copy.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    const aSeen = a.spinsSinceSeen ?? Number.MAX_SAFE_INTEGER;
    const bSeen = b.spinsSinceSeen ?? Number.MAX_SAFE_INTEGER;
    if (aSeen !== bSeen) return aSeen - bSeen;
    return a.number - b.number;
  });
}
