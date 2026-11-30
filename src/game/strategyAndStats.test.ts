import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceStrategyAfterSpin,
  changeStrategy,
  changeStrategyBaseUnit,
  createInitialStrategyState,
  getActionableSuggestion,
} from './strategyEngine';
import {
  computeSessionStatistics,
  filterAndSortNumberStats,
} from './statisticsEngine';

test('Martingale doubles on each loss and resets to base unit on win', () => {
  let strat = createInitialStrategyState('martingale', 25, 'out_red');
  assert.equal(strat.rawSuggestedBet, 25);

  // Loss 1 -> $50
  strat = advanceStrategyAfterSpin(strat, -25, true);
  assert.equal(strat.rawSuggestedBet, 50);

  // Loss 2 -> $100
  strat = advanceStrategyAfterSpin(strat, -50, true);
  assert.equal(strat.rawSuggestedBet, 100);

  // Win -> resets to $25
  strat = advanceStrategyAfterSpin(strat, 100, true);
  assert.equal(strat.rawSuggestedBet, 25);
  assert.equal(strat.stepIndex, 0);
});

test("D'Alembert steps +1 unit on loss and -1 unit on win with 1-unit floor", () => {
  let strat = createInitialStrategyState('dalembert', 10, 'out_black');
  assert.equal(strat.rawSuggestedBet, 10);

  // Win at floor stays at $10
  strat = advanceStrategyAfterSpin(strat, 10, true);
  assert.equal(strat.rawSuggestedBet, 10);

  // Two losses -> $20 then $30
  strat = advanceStrategyAfterSpin(strat, -10, true);
  assert.equal(strat.rawSuggestedBet, 20);
  strat = advanceStrategyAfterSpin(strat, -20, true);
  assert.equal(strat.rawSuggestedBet, 30);

  // Win steps back down to $20
  strat = advanceStrategyAfterSpin(strat, 30, true);
  assert.equal(strat.rawSuggestedBet, 20);
});

test('Fibonacci advances 1 step on loss and steps back 2 on win', () => {
  let strat = createInitialStrategyState('fibonacci', 10, 'out_even');
  // Sequence multipliers: 1, 1, 2, 3, 5
  assert.equal(strat.rawSuggestedBet, 10);
  strat = advanceStrategyAfterSpin(strat, -10, true); // idx 1 => 1x
  assert.equal(strat.rawSuggestedBet, 10);
  strat = advanceStrategyAfterSpin(strat, -10, true); // idx 2 => 2x
  assert.equal(strat.rawSuggestedBet, 20);
  strat = advanceStrategyAfterSpin(strat, -20, true); // idx 3 => 3x
  assert.equal(strat.rawSuggestedBet, 30);
  strat = advanceStrategyAfterSpin(strat, -30, true); // idx 4 => 5x
  assert.equal(strat.rawSuggestedBet, 50);

  // Win steps back 2 => idx 2 => 2x ($20)
  strat = advanceStrategyAfterSpin(strat, 50, true);
  assert.equal(strat.rawSuggestedBet, 20);
});

test('Paroli doubles on wins up to 3 consecutive wins then resets, and clamps to balance', () => {
  let strat = createInitialStrategyState('paroli', 25, 'out_odd');
  strat = advanceStrategyAfterSpin(strat, 25, true); // 1 win -> 2x ($50)
  assert.equal(strat.rawSuggestedBet, 50);
  strat = advanceStrategyAfterSpin(strat, 50, true); // 2 wins -> 4x ($100)
  assert.equal(strat.rawSuggestedBet, 100);

  // Balance cap test
  const capped = getActionableSuggestion(strat, 60);
  assert.equal(capped.suggestedAmount, 60);
  assert.equal(capped.isCapped, true);

  // 3rd win completes cycle -> reset to $25
  strat = advanceStrategyAfterSpin(strat, 100, true);
  assert.equal(strat.rawSuggestedBet, 25);

  // Changing base unit scales current suggestion cleanly
  strat = changeStrategy(strat, 'dalembert');
  strat = advanceStrategyAfterSpin(strat, -25, true); // 2x
  strat = changeStrategyBaseUnit(strat, 50); // 2x of 50 = 100
  assert.equal(strat.rawSuggestedBet, 100);
});

test('Statistics engine computes accurate appearance percentages, hot/cold lists, parity ratios, and color ratios', () => {
  const empty = computeSessionStatistics([]);
  assert.equal(empty.totalSpins, 0);
  assert.equal(empty.numbers.length, 37);
  assert.equal(empty.hotNumbers.length, 0);
  assert.equal(empty.coldNumbers.length, 0);
  assert.equal(empty.evenCount, 0);
  assert.equal(empty.oddCount, 0);

  // 10 spins (newest first): 17 appears 3x (30%), 0 appears 2x (20%), 32 appears 2x (20%), 8 1x, 19 1x, 4 1x
  const spins = [17, 0, 32, 17, 8, 19, 32, 17, 4, 0];
  const stats = computeSessionStatistics(spins);
  assert.equal(stats.totalSpins, 10);
  assert.equal(stats.uniquePocketsHit, 6);
  assert.equal(stats.numbers[17].count, 3);
  assert.equal(stats.numbers[17].percentage, 30);
  assert.equal(stats.numbers[0].count, 2);
  assert.equal(stats.numbers[0].percentage, 20);
  assert.equal(stats.numbers[1].count, 0);
  assert.equal(stats.numbers[1].percentage, 0);

  // Hot #1 must be 17
  assert.equal(stats.hotNumbers[0].number, 17);
  assert.equal(stats.hotNumbers.length, 5);

  // Cold numbers must have count 0
  assert.equal(stats.coldNumbers.length, 5);
  assert.equal(stats.coldNumbers[0].count, 0);

  // Color ratios: Red (32, 19, 32) => 3 (30%); Green (0, 0) => 2 (20%); Black (17, 17, 8, 17, 4) => 5 (50%)
  assert.equal(stats.redCount, 3);
  assert.equal(stats.greenCount, 2);
  assert.equal(stats.blackCount, 5);
  assert.equal(stats.redPercent, 30);
  assert.equal(stats.greenPercent, 20);
  assert.equal(stats.blackPercent, 50);

  // Parity ratios: Odd (17x3, 19x1) => 4 (40%); Even (32x2, 8x1, 4x1) => 4 (40%); Zero (0x2) => 2 (20%)
  assert.equal(stats.oddCount, 4);
  assert.equal(stats.evenCount, 4);
  assert.equal(stats.oddPercent, 40);
  assert.equal(stats.evenPercent, 40);

  // Filter and sort helpers
  const onlyRedByFreq = filterAndSortNumberStats(stats.numbers, 'red', 'frequency_desc');
  assert.equal(onlyRedByFreq.length, 18);
  assert.equal(onlyRedByFreq[0].number, 32);
  assert.equal(onlyRedByFreq[0].count, 2);

  const onlyOdd = filterAndSortNumberStats(stats.numbers, 'odd', 'frequency_desc');
  assert.equal(onlyOdd.length, 18);
  assert.equal(onlyOdd[0].number, 17);
});
