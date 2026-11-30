import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BET_CATALOG,
  CALL_BET_PRESETS,
  WHEEL_NUMBERS,
  clearBets,
  createInitialState,
  doubleBets,
  getNumberColor,
  getPotentialMaxPayout,
  getTotalBet,
  placeBatchBets,
  placeBet,
  rebetLastRound,
  refillBalance,
  removeSpotBet,
  resolveSpin,
  undoLastBet,
} from './rouletteEngine';
import {
  createSpinKinematics,
  getPocketIndexAtAngle,
  sampleSpinPose,
} from './wheelPhysics';

test('European wheel contains exactly 37 unique numbers with 18 red, 18 black, 1 green', () => {
  assert.equal(WHEEL_NUMBERS.length, 37);
  const unique = new Set(WHEEL_NUMBERS);
  assert.equal(unique.size, 37);

  let red = 0;
  let black = 0;
  let green = 0;
  for (let n = 0; n <= 36; n++) {
    assert.equal(unique.has(n), true);
    const c = getNumberColor(n);
    if (c === 'red') red++;
    else if (c === 'black') black++;
    else green++;
  }
  assert.equal(green, 1);
  assert.equal(red, 18);
  assert.equal(black, 18);
});

test('placing, stacking, clamping all-in, undoing, removing, and clearing conserve bankroll', () => {
  let state = createInitialState(100);

  // Place $25 on Straight 17
  let res = placeBet(state, 'num_17', 25);
  assert.equal(res.changed, true);
  state = res.state;
  assert.equal(state.balance, 75);
  assert.equal(getTotalBet(state.activeBets), 25);

  // Stack another $25 on Straight 17
  res = placeBet(state, 'num_17', 25);
  state = res.state;
  assert.equal(state.balance, 50);
  assert.equal(state.activeBets.num_17, 50);

  // Attempting to place $100 clamps to remaining $50 all-in
  res = placeBet(state, 'out_red', 100);
  state = res.state;
  assert.equal(state.balance, 0);
  assert.equal(state.activeBets.out_red, 50);

  // Placing when balance is $0 fails gracefully with warning notice
  const emptyRes = placeBet(state, 'num_0', 5);
  assert.equal(emptyRes.changed, false);
  assert.equal(emptyRes.notice?.tone, 'warning');

  // Undo refunds the $50 on out_red
  state = undoLastBet(state).state;
  assert.equal(state.balance, 50);
  assert.equal(state.activeBets.out_red, undefined);

  // Right-click removeSpotBet refunds all $50 on num_17
  state = removeSpotBet(state, 'num_17').state;
  assert.equal(state.balance, 100);
  assert.equal(getTotalBet(state.activeBets), 0);

  // Place two bets and clear all
  state = placeBet(state, 'doz_1', 25).state;
  state = placeBet(state, 'col_3', 25).state;
  assert.equal(state.balance, 50);
  state = clearBets(state).state;
  assert.equal(state.balance, 100);
  assert.equal(getTotalBet(state.activeBets), 0);
});

test('double, rebet, call bets, and refill work accurately', () => {
  let state = createInitialState(500);
  state = placeBet(state, 'out_red', 50).state;
  state = placeBet(state, 'num_0', 25).state;

  // Double 2x
  const doubled = doubleBets(state);
  assert.equal(doubled.changed, true);
  state = doubled.state;
  assert.equal(getTotalBet(state.activeBets), 150);
  assert.equal(state.balance, 350);

  // Undo reverses entire double batch in one click
  state = undoLastBet(state).state;
  assert.equal(getTotalBet(state.activeBets), 75);
  assert.equal(state.balance, 425);

  // Resolve spin (losing number 2 black -> loses both out_red and num_0)
  const resolved = resolveSpin(state, 2);
  state = resolved.state;
  assert.equal(resolved.record.totalReturn, 0);
  assert.equal(state.balance, 425);
  assert.equal(getTotalBet(state.activeBets), 0);

  // Rebet restores exact $75 round wager
  state = rebetLastRound(state).state;
  assert.equal(state.activeBets.out_red, 50);
  assert.equal(state.activeBets.num_0, 25);
  assert.equal(state.balance, 350);

  // Refill adds $1,000
  state = refillBalance(state, 1000).state;
  assert.equal(state.balance, 1350);

  // Call bet preset (Tiers = 6 splits * $10 = $60)
  const tiers = CALL_BET_PRESETS.find((p) => p.id === 'tiers')!;
  const batchRes = placeBatchBets(state, tiers.betIds, 10);
  assert.equal(batchRes.changed, true);
  assert.equal(batchRes.state.balance, 1290);
});

test('payouts calculate accurately for straight, split, corner, dozen, column, outside, and zero house edge', () => {
  // Straight Up (35:1 -> 36x return)
  let s = createInitialState(1000);
  s = placeBet(s, 'num_17', 10).state;
  let { record } = resolveSpin(s, 17);
  assert.equal(record.totalReturn, 360);
  assert.equal(record.netProfit, 350);

  // Split 17/20 (17:1 -> 18x return)
  s = createInitialState(1000);
  s = placeBet(s, 'split_17_20', 10).state;
  record = resolveSpin(s, 20).record;
  assert.equal(record.totalReturn, 180);

  // Corner 16/17/19/20 (8:1 -> 9x return)
  s = createInitialState(1000);
  s = placeBet(s, 'corner_16_17_19_20', 10).state;
  record = resolveSpin(s, 19).record;
  assert.equal(record.totalReturn, 90);

  // Dozen & Column (2:1 -> 3x return)
  s = createInitialState(1000);
  s = placeBet(s, 'doz_2', 20).state; // 13..24
  s = placeBet(s, 'col_2', 20).state; // 2,5,8,11,14,17,20...
  assert.equal(getPotentialMaxPayout(s.activeBets), 120);
  record = resolveSpin(s, 17).record;
  assert.equal(record.totalReturn, 120);

  // Outside bets lose when 0 hits (European single-zero rule)
  s = createInitialState(1000);
  s = placeBet(s, 'out_red', 25).state;
  s = placeBet(s, 'out_even', 25).state;
  s = placeBet(s, 'out_low', 25).state;
  record = resolveSpin(s, 0).record;
  assert.equal(record.totalReturn, 0);
  assert.equal(record.netProfit, -75);

  // Sanity check that all call bet IDs exist in BET_CATALOG
  for (const preset of CALL_BET_PRESETS) {
    for (const id of preset.betIds) {
      assert.ok(BET_CATALOG[id], `Missing bet catalog entry: ${id}`);
    }
  }
});

test('resolveSpin produces exact per-spot winningPayouts for each winning chip stack', () => {
  let s = createInitialState(1000);
  s = placeBet(s, 'num_17', 10).state;      // 35:1 -> $360 return ($350 profit)
  s = placeBet(s, 'split_17_20', 20).state; // 17:1 -> $360 return ($340 profit)
  s = placeBet(s, 'out_black', 25).state;   // 1:1  -> $50 return ($25 profit)
  s = placeBet(s, 'out_red', 25).state;     // loses on 17 Black

  const { record } = resolveSpin(s, 17);
  assert.equal(record.winningPayouts.length, 3);
  const byId = Object.fromEntries(record.winningPayouts.map((p) => [p.betId, p]));

  assert.deepEqual(byId.num_17, {
    betId: 'num_17',
    label: 'Straight 17',
    stake: 10,
    profit: 350,
    totalReturn: 360,
  });
  assert.deepEqual(byId.split_17_20, {
    betId: 'split_17_20',
    label: 'Split 17/20',
    stake: 20,
    profit: 340,
    totalReturn: 360,
  });
  assert.deepEqual(byId.out_black, {
    betId: 'out_black',
    label: 'Black',
    stake: 25,
    profit: 25,
    totalReturn: 50,
  });
  assert.equal(byId.out_red, undefined);
  assert.equal(record.totalReturn, 770);
});

test('wheel physics always settles the ball squarely inside the exact winning pocket for all 37 numbers', () => {
  for (let i = 0; i < WHEEL_NUMBERS.length; i++) {
    const targetNum = WHEEL_NUMBERS[i];
    const kinematics = createSpinKinematics(1.234, targetNum, false, () => 0.42);
    const finalPose = sampleSpinPose(kinematics, 1);
    const settledPocketIdx = getPocketIndexAtAngle(finalPose.wheelAngle, finalPose.ballAngle);
    assert.equal(
      WHEEL_NUMBERS[settledPocketIdx],
      targetNum,
      `Expected ball to land on ${targetNum}, landed on ${WHEEL_NUMBERS[settledPocketIdx]}`
    );
  }
});
