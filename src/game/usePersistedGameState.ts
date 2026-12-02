import { useCallback, useEffect, useState } from 'react';
import {
  BET_CATALOG,
  BetStackAction,
  RouletteState,
  SpinRecord,
  WinningSpotPayout,
  createInitialState,
  getNumberColor,
} from './rouletteEngine';

export const GAME_STATE_STORAGE_KEY = 'monte_carlo_roulette_session_v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return null;
}

function isFiniteNonNegativeNumber(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0;
}

function isValidPocketNumber(val: unknown): val is number {
  return (
    typeof val === 'number' &&
    Number.isInteger(val) &&
    val >= 0 &&
    val <= 36
  );
}

function sanitizeBetsRecord(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const clean: Record<string, number> = {};
  for (const [betId, amount] of Object.entries(raw as Record<string, unknown>)) {
    if (
      BET_CATALOG[betId] &&
      typeof amount === 'number' &&
      Number.isFinite(amount) &&
      amount > 0
    ) {
      clean[betId] = Math.round(amount);
    }
  }
  return clean;
}

function sanitizeBetHistoryStack(raw: unknown): BetStackAction[] {
  if (!Array.isArray(raw)) return [];
  const stack: BetStackAction[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Record<string, unknown>;
    const type =
      candidate.type === 'batch'
        ? 'batch'
        : candidate.type === 'single'
        ? 'single'
        : null;
    if (!type || !Array.isArray(candidate.entries)) continue;

    const entries: Array<{ betId: string; amount: number }> = [];
    for (const entry of candidate.entries) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      if (
        typeof e.betId === 'string' &&
        BET_CATALOG[e.betId] &&
        typeof e.amount === 'number' &&
        Number.isFinite(e.amount) &&
        e.amount > 0
      ) {
        entries.push({ betId: e.betId, amount: Math.round(e.amount) });
      }
    }

    if (entries.length > 0) {
      stack.push({ type, entries });
    }
  }

  return stack;
}

function sanitizeWinningPayouts(raw: unknown): WinningSpotPayout[] {
  if (!Array.isArray(raw)) return [];
  const payouts: WinningSpotPayout[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Record<string, unknown>;
    if (
      typeof p.betId === 'string' &&
      BET_CATALOG[p.betId] &&
      typeof p.label === 'string' &&
      isFiniteNonNegativeNumber(p.stake) &&
      isFiniteNonNegativeNumber(p.profit) &&
      isFiniteNonNegativeNumber(p.totalReturn)
    ) {
      payouts.push({
        betId: p.betId,
        label: p.label,
        stake: Math.round(p.stake),
        profit: Math.round(p.profit),
        totalReturn: Math.round(p.totalReturn),
      });
    }
  }

  return payouts;
}

function sanitizeSpinRecord(raw: unknown, fallbackId: number): SpinRecord | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (!isValidPocketNumber(r.winningNumber)) return null;

  const winningNumber = r.winningNumber;
  const id =
    typeof r.id === 'number' && Number.isInteger(r.id) && r.id > 0
      ? r.id
      : fallbackId;
  const totalBet = isFiniteNonNegativeNumber(r.totalBet) ? Math.round(r.totalBet) : 0;
  const totalReturn = isFiniteNonNegativeNumber(r.totalReturn)
    ? Math.round(r.totalReturn)
    : 0;
  const netProfit =
    typeof r.netProfit === 'number' && Number.isFinite(r.netProfit)
      ? Math.round(r.netProfit)
      : totalReturn - totalBet;

  const winningBetIds = Array.isArray(r.winningBetIds)
    ? r.winningBetIds.filter(
        (betId): betId is string =>
          typeof betId === 'string' && Boolean(BET_CATALOG[betId])
      )
    : [];

  const balanceAfter = isFiniteNonNegativeNumber(r.balanceAfter)
    ? Math.round(r.balanceAfter)
    : undefined;

  return {
    id,
    winningNumber,
    color: getNumberColor(winningNumber),
    totalBet,
    totalReturn,
    netProfit,
    ...(balanceAfter !== undefined ? { balanceAfter } : {}),
    winningBetIds,
    winningPayouts: sanitizeWinningPayouts(r.winningPayouts),
  };
}

/**
 * Parses and validates a serialized `RouletteState` JSON string from `localStorage`.
 * Returns `null` if the payload is missing or corrupted beyond recovery.
 */
export function parsePersistedGameState(
  rawJson: string | null,
  fallbackStartingBalance = 1000
): RouletteState | null {
  if (!rawJson || typeof rawJson !== 'string') {
    return null;
  }

  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }

    const obj = parsed as Record<string, unknown>;
    if (!isFiniteNonNegativeNumber(obj.balance)) {
      return null;
    }

    const startingBalance =
      isFiniteNonNegativeNumber(obj.startingBalance) && obj.startingBalance > 0
        ? Math.round(obj.startingBalance)
        : fallbackStartingBalance;

    const balance = Math.round(obj.balance);
    const activeBets = sanitizeBetsRecord(obj.activeBets);
    const betHistoryStack = sanitizeBetHistoryStack(obj.betHistoryStack);
    const lastRoundBets = sanitizeBetsRecord(obj.lastRoundBets);

    const spinHistory: SpinRecord[] = [];
    if (Array.isArray(obj.spinHistory)) {
      obj.spinHistory.slice(0, 24).forEach((item, idx) => {
        const clean = sanitizeSpinRecord(item, obj.spinHistory ? (obj.spinHistory as unknown[]).length - idx : idx + 1);
        if (clean) spinHistory.push(clean);
      });
    }

    let allSpinNumbers: number[] = [];
    if (Array.isArray(obj.allSpinNumbers)) {
      allSpinNumbers = obj.allSpinNumbers.filter(isValidPocketNumber);
    } else if (spinHistory.length > 0) {
      allSpinNumbers = spinHistory.map((s) => s.winningNumber);
    }

    const totalSpins =
      isFiniteNonNegativeNumber(obj.totalSpins)
        ? Math.max(Math.round(obj.totalSpins), allSpinNumbers.length)
        : allSpinNumbers.length;

    const totalWagered = isFiniteNonNegativeNumber(obj.totalWagered)
      ? Math.round(obj.totalWagered)
      : 0;
    const totalReturned = isFiniteNonNegativeNumber(obj.totalReturned)
      ? Math.round(obj.totalReturned)
      : 0;
    const biggestWin = isFiniteNonNegativeNumber(obj.biggestWin)
      ? Math.round(obj.biggestWin)
      : 0;

    const lastResult =
      sanitizeSpinRecord(obj.lastResult, totalSpins || 1) ??
      (spinHistory.length > 0 ? spinHistory[0] : null);

    return {
      balance,
      startingBalance,
      activeBets,
      betHistoryStack,
      lastRoundBets,
      spinHistory,
      allSpinNumbers,
      lastResult,
      totalSpins,
      totalWagered,
      totalReturned,
      biggestWin,
    };
  } catch {
    return null;
  }
}

/**
 * Loads a persisted `RouletteState` from storage, or creates a fresh initial state if none exists.
 */
export function loadPersistedGameState(
  defaultStartingBalance = 1000,
  storage: StorageLike | null = getDefaultStorage()
): { state: RouletteState; hasSavedSession: boolean } {
  if (!storage) {
    return {
      state: createInitialState(defaultStartingBalance),
      hasSavedSession: false,
    };
  }

  try {
    const raw = storage.getItem(GAME_STATE_STORAGE_KEY);
    const parsed = parsePersistedGameState(raw, defaultStartingBalance);
    if (parsed) {
      const hasProgress =
        parsed.totalSpins > 0 ||
        Object.keys(parsed.activeBets).length > 0 ||
        Object.keys(parsed.lastRoundBets).length > 0 ||
        parsed.balance !== parsed.startingBalance;
      return {
        state: parsed,
        hasSavedSession: hasProgress,
      };
    }
  } catch {
    // Fallback to initial state on storage read failure
  }

  return {
    state: createInitialState(defaultStartingBalance),
    hasSavedSession: false,
  };
}

/**
 * Saves the current `RouletteState` (balance, active bets, bet history stack, spin history, and totals)
 * into `localStorage`.
 */
export function savePersistedGameState(
  state: RouletteState,
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(GAME_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or private browsing storage errors
  }
}

/**
 * Removes the persisted `RouletteState` from `localStorage`.
 */
export function clearPersistedGameState(
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.removeItem(GAME_STATE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export interface UsePersistedGameStateReturn {
  gameState: RouletteState;
  setGameState: React.Dispatch<React.SetStateAction<RouletteState>>;
  hasSavedSession: boolean;
  resetPersistedSession: (newStartingBankroll?: number) => RouletteState;
}

/**
 * Custom React hook that persists `gameState` (balance, active bets, undo stack, last round bets,
 * spin history, and session metrics) to `localStorage` across browser refreshes or accidental closure.
 */
export function usePersistedGameState(
  defaultStartingBankroll = 1000
): UsePersistedGameStateReturn {
  const [initialLoad] = useState(() =>
    loadPersistedGameState(defaultStartingBankroll)
  );
  const [gameState, setGameState] = useState<RouletteState>(initialLoad.state);
  const [hasSavedSession, setHasSavedSession] = useState<boolean>(
    initialLoad.hasSavedSession
  );

  useEffect(() => {
    savePersistedGameState(gameState);
    const hasProgress =
      gameState.totalSpins > 0 ||
      Object.keys(gameState.activeBets).length > 0 ||
      Object.keys(gameState.lastRoundBets).length > 0 ||
      gameState.balance !== gameState.startingBalance;
    setHasSavedSession(hasProgress);
  }, [gameState]);

  const resetPersistedSession = useCallback(
    (newStartingBankroll = defaultStartingBankroll): RouletteState => {
      const fresh = createInitialState(newStartingBankroll);
      clearPersistedGameState();
      savePersistedGameState(fresh);
      setGameState(fresh);
      setHasSavedSession(false);
      return fresh;
    },
    [defaultStartingBankroll]
  );

  return {
    gameState,
    setGameState,
    hasSavedSession,
    resetPersistedSession,
  };
}
