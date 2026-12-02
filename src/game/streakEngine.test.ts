import test from 'node:test';
import assert from 'node:assert/strict';
import { computeWinningStreak } from './streakEngine';

test('computeWinningStreak returns idle state when no spins exist', () => {
  const summary = computeWinningStreak([]);
  assert.equal(summary.primary.category, 'none');
  assert.equal(summary.primary.count, 0);
  assert.equal(summary.primary.label, 'No active streak');
  assert.equal(summary.primary.isStreak, false);
  assert.equal(summary.primary.intensity, 'idle');
  assert.equal(summary.activeStreaks.length, 0);
});

test('computeWinningStreak tracks consecutive Red, Black, and Green color runs ("3 Red Wins in a row")', () => {
  // 32 (Red), 19 (Red), 12 (Red), 4 (Black)
  const redStreak = computeWinningStreak([32, 19, 12, 4]);
  assert.equal(redStreak.primary.category, 'color');
  assert.equal(redStreak.primary.key, 'red');
  assert.equal(redStreak.primary.count, 3);
  assert.equal(redStreak.primary.label, '3 Red Wins in a row');
  assert.equal(redStreak.primary.tone, 'red');
  assert.equal(redStreak.primary.intensity, 'hot');
  assert.equal(redStreak.primary.isStreak, true);
  assert.ok(redStreak.primary.coveredNumbers.includes(32));

  // 5 Black spins in a row -> blazing intensity
  const blackStreak = computeWinningStreak([26, 15, 4, 2, 17, 32]);
  assert.equal(blackStreak.primary.category, 'color');
  assert.equal(blackStreak.primary.key, 'black');
  assert.equal(blackStreak.primary.count, 5);
  assert.equal(blackStreak.primary.label, '5 Black Wins in a row');
  assert.equal(blackStreak.primary.intensity, 'blazing');

  // 2 Green Zero spins in a row
  const greenStreak = computeWinningStreak([0, 0, 32]);
  assert.equal(greenStreak.primary.category, 'color');
  assert.equal(greenStreak.primary.key, 'green');
  assert.equal(greenStreak.primary.count, 2);
  assert.equal(greenStreak.primary.label, '2 Green Wins in a row');
  assert.equal(greenStreak.primary.intensity, 'building');
});

test('computeWinningStreak falls back to Parity or Range streaks when colors alternate', () => {
  // 19 (Red, Odd, High), 15 (Black, Odd, Low), 1 (Red, Odd, Low)
  // Colors alternate (Red, Black, Red), so color streak is 1, while Odd streak is 3!
  const oddStreak = computeWinningStreak([19, 15, 1, 20]);
  assert.equal(oddStreak.primary.category, 'parity');
  assert.equal(oddStreak.primary.key, 'odd');
  assert.equal(oddStreak.primary.count, 3);
  assert.equal(oddStreak.primary.label, '3 Odd Wins in a row');
  assert.equal(oddStreak.primary.isStreak, true);

  // 19 (Red, Odd, High), 20 (Black, Even, High), 21 (Red, Odd, High)
  // Colors alternate AND Parity alternates, while High (19-36) is 3 in a row!
  const highStreak = computeWinningStreak([19, 20, 21, 4]);
  assert.equal(highStreak.primary.category, 'range');
  assert.equal(highStreak.primary.key, 'high');
  assert.equal(highStreak.primary.count, 3);
  assert.equal(highStreak.primary.label, '3 High Wins in a row');
});

test('computeWinningStreak reports single-spin color state when no 2+ streak exists', () => {
  // Single spin: 14 (Red)
  const singleRed = computeWinningStreak([14]);
  assert.equal(singleRed.primary.category, 'color');
  assert.equal(singleRed.primary.count, 1);
  assert.equal(singleRed.primary.label, '1 Red Win');
  assert.equal(singleRed.primary.intensity, 'single');
  assert.equal(singleRed.primary.isStreak, false);

  // Two completely opposite spins: 20 (Black, Even, High, 2nd Dozen) after 1 (Red, Odd, Low, 1st Dozen)
  const noMultiStreak = computeWinningStreak([20, 1]);
  assert.equal(noMultiStreak.primary.category, 'color');
  assert.equal(noMultiStreak.primary.count, 1);
  assert.equal(noMultiStreak.primary.label, '1 Black Win');
  assert.equal(noMultiStreak.primary.isStreak, false);
});
