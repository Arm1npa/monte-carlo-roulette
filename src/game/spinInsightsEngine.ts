import { NumberColor, WHEEL_NUMBERS, getNumberColor } from './rouletteEngine';

export type InsightSortMode = 'numeric' | 'frequency' | 'wheel';

export type TemperatureTier = 'hot' | 'cold' | 'neutral';

export interface SpinInsightBarItem {
  number: number;
  color: NumberColor;
  count: number;
  /** Appearance share in range [0, 100] */
  percentage: number;
  /** Number of spins elapsed since last appearance (0 = most recent spin), null if never seen */
  spinsSinceSeen: number | null;
  tier: TemperatureTier;
  /** 1..3 for Top 3 hot numbers, null otherwise */
  hotRank: number | null;
  /** 1..3 for Bottom 3 cold numbers, null otherwise */
  coldRank: number | null;
}

export interface SectorSummary {
  id: 'zero' | 'doz_1' | 'doz_2' | 'doz_3';
  label: string;
  count: number;
  percentage: number;
}

export interface SpinInsightsData {
  totalSpins: number;
  expectedCount: number;
  maxCount: number;
  uniqueHitCount: number;
  /** All 37 pockets (0..36) in numeric order with hot/cold tier annotations */
  items: SpinInsightBarItem[];
  /** Top 3 most frequent pockets (only pockets with count > 0) */
  hotTop3: SpinInsightBarItem[];
  /** Bottom 3 least frequent / longest-drought pockets (disjoint from hotTop3) */
  coldBottom3: SpinInsightBarItem[];
  sectors: SectorSummary[];
}

const WHEEL_INDEX_MAP = new Map<number, number>(
  WHEEL_NUMBERS.map((num, idx) => [num, idx])
);

/**
 * Computes full-session winning number distribution across all 37 European roulette
 * pockets (0..36) and highlights the exact Top 3 Hot and Bottom 3 Cold numbers.
 * Expects `allSpinNumbers` ordered newest-first (index 0 = most recent spin).
 */
export function computeSpinInsights(allSpinNumbers: readonly number[]): SpinInsightsData {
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

  let maxCount = 0;
  let uniqueHitCount = 0;
  let zeroCount = 0;
  let doz1Count = 0;
  let doz2Count = 0;
  let doz3Count = 0;

  const baseItems: SpinInsightBarItem[] = [];
  for (let n = 0; n <= 36; n++) {
    const count = counts[n];
    if (count > maxCount) maxCount = count;
    if (count > 0) uniqueHitCount += 1;

    if (n === 0) zeroCount += count;
    else if (n <= 12) doz1Count += count;
    else if (n <= 24) doz2Count += count;
    else doz3Count += count;

    baseItems.push({
      number: n,
      color: getNumberColor(n),
      count,
      percentage: totalSpins > 0 ? (count / totalSpins) * 100 : 0,
      spinsSinceSeen: lastSeenIndex[n],
      tier: 'neutral',
      hotRank: null,
      coldRank: null,
    });
  }

  const hotRankMap = new Map<number, number>();
  const coldRankMap = new Map<number, number>();

  if (totalSpins > 0) {
    // Hot (Top 3): highest hit count, tie-broken by most recently seen, then numeric order
    const rankedHot = [...baseItems]
      .filter((item) => item.count > 0)
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        const aSeen = a.spinsSinceSeen ?? Number.MAX_SAFE_INTEGER;
        const bSeen = b.spinsSinceSeen ?? Number.MAX_SAFE_INTEGER;
        if (aSeen !== bSeen) return aSeen - bSeen;
        return a.number - b.number;
      })
      .slice(0, 3);

    rankedHot.forEach((item, idx) => {
      hotRankMap.set(item.number, idx + 1);
    });

    // Cold (Bottom 3): lowest hit count, tie-broken by longest drought (never-seen first),
    // strictly excluding already-designated Hot numbers
    const rankedCold = [...baseItems]
      .filter((item) => !hotRankMap.has(item.number))
      .sort((a, b) => {
        if (a.count !== b.count) return a.count - b.count;
        const aDrought = a.spinsSinceSeen ?? Number.MAX_SAFE_INTEGER;
        const bDrought = b.spinsSinceSeen ?? Number.MAX_SAFE_INTEGER;
        if (bDrought !== aDrought) return bDrought - aDrought;
        return a.number - b.number;
      })
      .slice(0, 3);

    rankedCold.forEach((item, idx) => {
      coldRankMap.set(item.number, idx + 1);
    });
  }

  const items: SpinInsightBarItem[] = baseItems.map((item) => {
    const hotRank = hotRankMap.get(item.number) ?? null;
    const coldRank = coldRankMap.get(item.number) ?? null;
    const tier: TemperatureTier =
      hotRank !== null ? 'hot' : coldRank !== null ? 'cold' : 'neutral';
    return {
      ...item,
      tier,
      hotRank,
      coldRank,
    };
  });

  const hotTop3 = items
    .filter((item) => item.hotRank !== null)
    .sort((a, b) => (a.hotRank ?? 99) - (b.hotRank ?? 99));

  const coldBottom3 = items
    .filter((item) => item.coldRank !== null)
    .sort((a, b) => (a.coldRank ?? 99) - (b.coldRank ?? 99));

  const pct = (c: number) => (totalSpins > 0 ? (c / totalSpins) * 100 : 0);

  const sectors: SectorSummary[] = [
    { id: 'zero', label: 'Zero (0)', count: zeroCount, percentage: pct(zeroCount) },
    { id: 'doz_1', label: '1st 12', count: doz1Count, percentage: pct(doz1Count) },
    { id: 'doz_2', label: '2nd 12', count: doz2Count, percentage: pct(doz2Count) },
    { id: 'doz_3', label: '3rd 12', count: doz3Count, percentage: pct(doz3Count) },
  ];

  return {
    totalSpins,
    expectedCount: totalSpins / 37,
    maxCount,
    uniqueHitCount,
    items,
    hotTop3,
    coldBottom3,
    sectors,
  };
}

/**
 * Returns a sorted copy of the 37 pocket items for the requested chart ordering.
 */
export function sortInsightItems(
  items: readonly SpinInsightBarItem[],
  mode: InsightSortMode
): SpinInsightBarItem[] {
  const copy = [...items];
  if (mode === 'numeric') {
    return copy.sort((a, b) => a.number - b.number);
  }
  if (mode === 'wheel') {
    return copy.sort(
      (a, b) => (WHEEL_INDEX_MAP.get(a.number) ?? 99) - (WHEEL_INDEX_MAP.get(b.number) ?? 99)
    );
  }
  // 'frequency': hottest on the far left -> coldest (Bottom 3) on the far right
  return copy.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    // Place Hot Top 3 first in rank order (#1, #2, #3)
    const aHot = a.hotRank ?? 99;
    const bHot = b.hotRank ?? 99;
    if (aHot !== bHot) return aHot - bHot;
    // Place Cold Bottom 3 last on the far right (#3, #2, #1 so #1 coldest is rightmost)
    const aColdOrder = a.coldRank !== null ? 4 - a.coldRank : 0;
    const bColdOrder = b.coldRank !== null ? 4 - b.coldRank : 0;
    if (aColdOrder !== bColdOrder) return aColdOrder - bColdOrder;
    const aSeen = a.spinsSinceSeen ?? Number.MAX_SAFE_INTEGER;
    const bSeen = b.spinsSinceSeen ?? Number.MAX_SAFE_INTEGER;
    if (aSeen !== bSeen) return aSeen - bSeen;
    return a.number - b.number;
  });
}
