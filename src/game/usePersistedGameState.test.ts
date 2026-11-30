import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GAME_STATE_STORAGE_KEY,
  StorageLike,
  clearPersistedGameState,
  loadPersistedGameState,
  parsePersistedGameState,
  savePersistedGameState,
} from './usePersistedGameState';
import {
  createInitialState,
  placeBet,
  resolveSpin,
} from './rouletteEngine';

function createMemoryStorage(): StorageLike & { store: Record<string, string> } {
  const store: Record<string, string> = {};
  return {
    store,
    getItem(key: string) {
      return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
    },
    setItem(key: string, value: string) {
      store[key] = value;
    },
    removeItem(key: string) {
      delete store[key];
    },
  };
}

test('savePersistedGameState and loadPersistedGameState preserve balance, activeBets, undo stack, and spin history', () => {
  const storage = createMemoryStorage();

  // Start with $5,000, place bets, resolve a spin, and place new active bets
  let state = createInitialState(5000);
  state = placeBet(state, 'num_17', 100).state;
  state = placeBet(state, 'out_red', 50).state;
  state = resolveSpin(state, 17).state; // Wins 3600 on 17 -> balance 8450

  // Place two new active bets before simulated browser refresh
  state = placeBet(state, 'split_17_20', 25).state;
  state = placeBet(state, 'doz_2', 50).state;

  savePersistedGameState(state, storage);

  const loaded = loadPersistedGameState(1000, storage);
  assert.equal(loaded.hasSavedSession, true);
  assert.equal(loaded.state.balance, state.balance);
  assert.equal(loaded.state.startingBalance, 5000);
  assert.deepEqual(loaded.state.activeBets, {
    split_17_20: 25,
    doz_2: 50,
  });
  assert.equal(loaded.state.betHistoryStack.length, 2);
  assert.deepEqual(loaded.state.lastRoundBets, {
    num_17: 100,
    out_red: 50,
  });
  assert.equal(loaded.state.totalSpins, 1);
  assert.deepEqual(loaded.state.allSpinNumbers, [17]);
  assert.equal(loaded.state.spinHistory.length, 1);
  assert.equal(loaded.state.spinHistory[0].winningNumber, 17);
  assert.equal(loaded.state.spinHistory[0].totalReturn, 3600);
});

test('parsePersistedGameState safely rejects corrupted JSON and strips unknown bet IDs', () => {
  assert.equal(parsePersistedGameState(null), null);
  assert.equal(parsePersistedGameState('{not-valid-json'), null);
  assert.equal(parsePersistedGameState(JSON.stringify({ balance: -50 })), null);

  const partialPayload = JSON.stringify({
    balance: 1425,
    startingBalance: 1000,
    activeBets: {
      num_17: 25,
      invalid_spot_xyz: 999,
      out_red: -10,
    },
    betHistoryStack: [
      {
        type: 'single',
        entries: [
          { betId: 'num_17', amount: 25 },
          { betId: 'bogus_bet', amount: 100 },
        ],
      },
    ],
    spinHistory: [
      {
        id: 1,
        winningNumber: 32,
        totalBet: 50,
        totalReturn: 100,
      },
      {
        id: 2,
        winningNumber: 99, // invalid pocket > 36
      },
    ],
  });

  const recovered = parsePersistedGameState(partialPayload, 1000);
  assert.ok(recovered);
  assert.equal(recovered.balance, 1425);
  assert.deepEqual(recovered.activeBets, { num_17: 25 });
  assert.equal(recovered.betHistoryStack.length, 1);
  assert.equal(recovered.betHistoryStack[0].entries.length, 1);
  assert.equal(recovered.spinHistory.length, 1);
  assert.equal(recovered.spinHistory[0].winningNumber, 32);
  assert.equal(recovered.spinHistory[0].color, 'red');
});

test('clearPersistedGameState removes stored session and resets to fresh state on reload', () => {
  const storage = createMemoryStorage();
  const state = placeBet(createInitialState(1000), 'out_black', 100).state;
  savePersistedGameState(state, storage);
  assert.ok(storage.getItem(GAME_STATE_STORAGE_KEY));

  clearPersistedGameState(storage);
  assert.equal(storage.getItem(GAME_STATE_STORAGE_KEY), null);

  const afterClear = loadPersistedGameState(1000, storage);
  assert.equal(afterClear.hasSavedSession, false);
  assert.equal(afterClear.state.balance, 1000);
  assert.deepEqual(afterClear.state.activeBets, {});
});
