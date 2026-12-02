import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState,
  placeBet,
  refillBalance,
  resolveSpin,
} from './rouletteEngine';
import { buildBankrollTrendSeries } from './bankrollChartEngine';

test('buildBankrollTrendSeries handles fresh 0-spin session cleanly', () => {
  const state = createInitialState(1000);
  const summary = buildBankrollTrendSeries(state);

  assert.equal(summary.points.length, 1);
  assert.equal(summary.points[0].label, 'Start');
  assert.equal(summary.points[0].balance, 1000);
  assert.equal(summary.startingBalance, 1000);
  assert.equal(summary.currentBalance, 1000);
  assert.equal(summary.netSessionDelta, 0);
  assert.equal(summary.netBettingProfit, 0);
  assert.equal(summary.peakBalance, 1000);
  assert.equal(summary.lowestBalance, 1000);
  assert.equal(summary.trendTone, 'neutral');
});

test('buildBankrollTrendSeries tracks chronological spin progression, peak, trough, and unspun chips on felt', () => {
  let state = createInitialState(1000);

  // Spin 1: Bet $100 on Red, land on 32 (Red) -> +$100 profit -> $1,100 balance
  state = placeBet(state, 'out_red', 100).state;
  state = resolveSpin(state, 32).state;

  // Spin 2: Bet $200 on Red, land on 15 (Black) -> -$200 loss -> $900 balance
  state = placeBet(state, 'out_red', 200).state;
  state = resolveSpin(state, 15).state;

  // Spin 3: Bet $25 on Straight 17, land on 17 -> +$875 profit ($900 return) -> $1,775 balance
  state = placeBet(state, 'num_17', 25).state;
  state = resolveSpin(state, 17).state;

  // Place $75 on felt without spinning yet (equity remains $1,775)
  state = placeBet(state, 'doz_1', 75).state;

  const summary = buildBankrollTrendSeries(state);
  assert.equal(summary.points.length, 4);
  assert.deepEqual(
    summary.points.map((p) => ({ label: p.label, balance: p.balance })),
    [
      { label: 'Start', balance: 1000 },
      { label: '#1', balance: 1100 },
      { label: '#2', balance: 900 },
      { label: '#3', balance: 1775 },
    ]
  );

  assert.equal(summary.currentBalance, 1775);
  assert.equal(summary.netSessionDelta, 775);
  assert.equal(summary.netBettingProfit, 775);
  assert.equal(summary.peakBalance, 1775);
  assert.equal(summary.lowestBalance, 900);
  assert.equal(summary.winningSpins, 2);
  assert.equal(summary.losingSpins, 1);
  assert.equal(summary.trendTone, 'positive');
  assert.ok(summary.yDomain[0] <= 900);
  assert.ok(summary.yDomain[1] >= 1775);
});

test('buildBankrollTrendSeries includes post-spin refill point when player tops up bankroll', () => {
  let state = createInitialState(1000);
  state = placeBet(state, 'out_black', 100).state;
  state = resolveSpin(state, 32).state; // Loses $100 -> balance $900
  state = refillBalance(state, 1000).state; // Refills +$1,000 -> balance $1,900

  const summary = buildBankrollTrendSeries(state);
  assert.equal(summary.points.length, 3);
  assert.equal(summary.points[0].balance, 1000);
  assert.equal(summary.points[1].balance, 900);
  assert.equal(summary.points[2].label, 'Now');
  assert.equal(summary.points[2].balance, 1900);
  assert.equal(summary.points[2].eventType, 'refill');
  assert.equal(summary.netBettingProfit, -100);
  assert.equal(summary.netSessionDelta, 900);
});
