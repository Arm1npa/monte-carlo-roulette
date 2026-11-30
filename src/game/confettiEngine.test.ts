import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateWinCelebration,
  spawnCelebrationParticles,
  stepCelebrationParticles,
} from './confettiEngine';
import { SpinRecord } from './rouletteEngine';

function makeRecord(overrides: Partial<SpinRecord>): SpinRecord {
  return {
    id: 1,
    winningNumber: 17,
    color: 'black',
    totalBet: 25,
    totalReturn: 0,
    netProfit: -25,
    winningBetIds: [],
    winningPayouts: [],
    ...overrides,
  };
}

test('evaluateWinCelebration returns false for losing spins or net-negative returns', () => {
  const loss = evaluateWinCelebration(makeRecord({ totalBet: 50, totalReturn: 0, netProfit: -50 }));
  assert.equal(loss.isLargePayout, false);
  assert.equal(loss.intensity, null);
  assert.equal(loss.particleCount, 0);

  const partialLoss = evaluateWinCelebration(
    makeRecord({ totalBet: 100, totalReturn: 50, netProfit: -50 })
  );
  assert.equal(partialLoss.isLargePayout, false);
  assert.equal(partialLoss.particleCount, 0);
});

test('evaluateWinCelebration triggers jackpot celebration for Straight Up wins or $500+ payouts', () => {
  const straightWin = evaluateWinCelebration(
    makeRecord({
      totalBet: 25,
      totalReturn: 900,
      netProfit: 875,
      winningBetIds: ['num_17'],
    })
  );
  assert.equal(straightWin.isLargePayout, true);
  assert.equal(straightWin.intensity, 'jackpot');
  assert.equal(straightWin.particleCount, 135);
  assert.ok(straightWin.headline.includes('JACKPOT PAYOUT'));
});

test('evaluateWinCelebration triggers grand celebration for Split, Corner, Dozen, or $150+ wins', () => {
  const cornerWin = evaluateWinCelebration(
    makeRecord({
      totalBet: 25,
      totalReturn: 225,
      netProfit: 200,
      winningBetIds: ['corner_16_17_19_20'],
    })
  );
  assert.equal(cornerWin.isLargePayout, true);
  assert.equal(cornerWin.intensity, 'grand');
  assert.equal(cornerWin.particleCount, 95);
  assert.ok(cornerWin.headline.includes('BIG WIN'));
});

test('spawnCelebrationParticles and stepCelebrationParticles simulate gravity, shimmer, and expiry cleanly', () => {
  let seed = 1;
  const deterministicRng = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const initial = spawnCelebrationParticles(1440, 900, 90, deterministicRng);
  assert.equal(initial.length, 90);

  // Step forward 100ms
  const stepped = stepCelebrationParticles(initial, 100);
  assert.equal(stepped.length, 90);
  assert.notEqual(stepped[0].x, initial[0].x);
  assert.notEqual(stepped[0].y, initial[0].y);
  assert.equal(stepped[0].lifeMs, 100);

  // Step forward 5000ms so all particles expire
  const expired = stepCelebrationParticles(stepped, 5000);
  assert.equal(expired.length, 0);
});
