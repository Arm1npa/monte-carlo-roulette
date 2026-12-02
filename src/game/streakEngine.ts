import {
  BET_CATALOG,
  NumberColor,
  getColorLabel,
  getNumberColor,
} from './rouletteEngine';

export type StreakCategory = 'none' | 'color' | 'parity' | 'range' | 'dozen';

export type StreakTone = 'neutral' | 'red' | 'black' | 'green' | 'gold';

export type StreakIntensity = 'idle' | 'single' | 'building' | 'hot' | 'blazing';

export interface ActiveStreakItem {
  category: Exclude<StreakCategory, 'none'>;
  key: string;
  count: number;
  /** Formatted streak text, e.g. "3 Red Wins in a row" */
  label: string;
  /** Short badge text for compact spaces, e.g. "3× Red" */
  shortLabel: string;
  tone: StreakTone;
  coveredNumbers: readonly number[];
}

export interface WinningStreakSummary {
  /** Primary streak to display in the header */
  primary: {
    category: StreakCategory;
    key: string;
    count: number;
    label: string;
    shortLabel: string;
    tone: StreakTone;
    intensity: StreakIntensity;
    isStreak: boolean;
    coveredNumbers: readonly number[];
  };
  /** All currently active streaks with count >= 2, ordered by priority */
  activeStreaks: ActiveStreakItem[];
}

function getIntensity(count: number): StreakIntensity {
  if (count <= 0) return 'idle';
  if (count === 1) return 'single';
  if (count === 2) return 'building';
  if (count <= 4) return 'hot';
  return 'blazing';
}

function getColorCoveredNumbers(color: NumberColor): readonly number[] {
  if (color === 'green') return [0];
  if (color === 'red') return BET_CATALOG.out_red.numbers;
  return BET_CATALOG.out_black.numbers;
}

function computeColorStreak(allSpinNumbers: readonly number[]): ActiveStreakItem | null {
  if (allSpinNumbers.length === 0) return null;
  const firstColor = getNumberColor(allSpinNumbers[0]);
  let count = 0;
  for (const num of allSpinNumbers) {
    if (getNumberColor(num) === firstColor) {
      count += 1;
    } else {
      break;
    }
  }

  const colorLabel = getColorLabel(firstColor);
  const label =
    count === 1
      ? `1 ${colorLabel} Win`
      : `${count} ${colorLabel} Wins in a row`;

  return {
    category: 'color',
    key: firstColor,
    count,
    label,
    shortLabel: `${count}× ${colorLabel}`,
    tone: firstColor,
    coveredNumbers: getColorCoveredNumbers(firstColor),
  };
}

function computeParityStreak(allSpinNumbers: readonly number[]): ActiveStreakItem | null {
  if (allSpinNumbers.length === 0 || allSpinNumbers[0] === 0) return null;
  const firstIsEven = allSpinNumbers[0] % 2 === 0;
  let count = 0;
  for (const num of allSpinNumbers) {
    if (num === 0) break;
    if ((num % 2 === 0) === firstIsEven) {
      count += 1;
    } else {
      break;
    }
  }

  const parityLabel = firstIsEven ? 'Even' : 'Odd';
  const coveredNumbers = firstIsEven
    ? BET_CATALOG.out_even.numbers
    : BET_CATALOG.out_odd.numbers;

  return {
    category: 'parity',
    key: firstIsEven ? 'even' : 'odd',
    count,
    label:
      count === 1
        ? `1 ${parityLabel} Win`
        : `${count} ${parityLabel} Wins in a row`,
    shortLabel: `${count}× ${parityLabel}`,
    tone: 'gold',
    coveredNumbers,
  };
}

function computeRangeStreak(allSpinNumbers: readonly number[]): ActiveStreakItem | null {
  if (allSpinNumbers.length === 0 || allSpinNumbers[0] === 0) return null;
  const firstIsLow = allSpinNumbers[0] >= 1 && allSpinNumbers[0] <= 18;
  let count = 0;
  for (const num of allSpinNumbers) {
    if (num === 0) break;
    const isLow = num >= 1 && num <= 18;
    if (isLow === firstIsLow) {
      count += 1;
    } else {
      break;
    }
  }

  const rangeLabel = firstIsLow ? 'Low' : 'High';
  const coveredNumbers = firstIsLow
    ? BET_CATALOG.out_low.numbers
    : BET_CATALOG.out_high.numbers;

  return {
    category: 'range',
    key: firstIsLow ? 'low' : 'high',
    count,
    label:
      count === 1
        ? `1 ${rangeLabel} Win`
        : `${count} ${rangeLabel} Wins in a row`,
    shortLabel: `${count}× ${rangeLabel}`,
    tone: 'gold',
    coveredNumbers,
  };
}

function getDozenKey(num: number): 'doz_1' | 'doz_2' | 'doz_3' | null {
  if (num < 1 || num > 36) return null;
  if (num <= 12) return 'doz_1';
  if (num <= 24) return 'doz_2';
  return 'doz_3';
}

function computeDozenStreak(allSpinNumbers: readonly number[]): ActiveStreakItem | null {
  if (allSpinNumbers.length === 0) return null;
  const firstDozen = getDozenKey(allSpinNumbers[0]);
  if (!firstDozen) return null;

  let count = 0;
  for (const num of allSpinNumbers) {
    if (getDozenKey(num) === firstDozen) {
      count += 1;
    } else {
      break;
    }
  }

  const dozenWord =
    firstDozen === 'doz_1'
      ? '1st Dozen'
      : firstDozen === 'doz_2'
      ? '2nd Dozen'
      : '3rd Dozen';

  return {
    category: 'dozen',
    key: firstDozen,
    count,
    label:
      count === 1
        ? `1 ${dozenWord} Win`
        : `${count} ${dozenWord} Wins in a row`,
    shortLabel: `${count}× ${dozenWord}`,
    tone: 'gold',
    coveredNumbers: BET_CATALOG[firstDozen].numbers,
  };
}

/**
 * Evaluates current consecutive winning number streaks from `allSpinNumbers`
 * (ordered newest-first, where index 0 is the most recent spin).
 *
 * Priority rules:
 * 1. When a Color streak (Red, Black, or Green) has count >= 2, it is always featured
 *    as the primary header indicator (e.g., "3 Red Wins in a row").
 * 2. If colors alternated (color streak === 1), the longest active streak with count >= 2
 *    across Parity (Odd/Even), Range (Low/High), or Dozen is featured.
 * 3. When no streak has reached 2 in a row yet (e.g., after the first spin),
 *    shows the single-spin color state (e.g., "1 Red Win").
 */
export function computeWinningStreak(
  allSpinNumbers: readonly number[]
): WinningStreakSummary {
  const validNumbers = allSpinNumbers.filter(
    (n) => Number.isInteger(n) && n >= 0 && n <= 36
  );

  if (validNumbers.length === 0) {
    return {
      primary: {
        category: 'none',
        key: 'none',
        count: 0,
        label: 'No active streak',
        shortLabel: 'No streak',
        tone: 'neutral',
        intensity: 'idle',
        isStreak: false,
        coveredNumbers: [],
      },
      activeStreaks: [],
    };
  }

  const colorStreak = computeColorStreak(validNumbers);
  const parityStreak = computeParityStreak(validNumbers);
  const rangeStreak = computeRangeStreak(validNumbers);
  const dozenStreak = computeDozenStreak(validNumbers);

  const candidates = [colorStreak, parityStreak, rangeStreak, dozenStreak].filter(
    (item): item is ActiveStreakItem => item !== null && item.count >= 2
  );

  let chosen: ActiveStreakItem;
  if (colorStreak && colorStreak.count >= 2) {
    chosen = colorStreak;
  } else if (candidates.length > 0) {
    // Pick highest count; tie-break by order in candidates (parity -> range -> dozen)
    chosen = candidates.reduce((best, curr) =>
      curr.count > best.count ? curr : best
    );
  } else {
    chosen = colorStreak!;
  }

  return {
    primary: {
      category: chosen.category,
      key: chosen.key,
      count: chosen.count,
      label: chosen.label,
      shortLabel: chosen.shortLabel,
      tone: chosen.tone,
      intensity: getIntensity(chosen.count),
      isStreak: chosen.count >= 2,
      coveredNumbers: chosen.coveredNumbers,
    },
    activeStreaks: candidates,
  };
}
