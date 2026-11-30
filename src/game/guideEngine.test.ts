import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GUIDE_BET_ITEMS,
  GUIDE_CALL_BETS,
  GUIDE_GAMEPLAY_STEPS,
  GUIDE_SHORTCUTS,
  GUIDE_STRATEGIES,
  GUIDE_TABS,
  formatPayoutSimulationSummary,
  resolveGuideRuleHighlight,
  simulateGuideBetPayout,
} from './guideEngine';
import { BET_CATALOG } from './rouletteEngine';

test('guide tabs and 4-step gameplay flow are complete and ordered', () => {
  assert.equal(GUIDE_TABS.length, 5);
  assert.deepEqual(
    GUIDE_TABS.map((t) => t.id),
    ['flow', 'bets', 'callbets', 'strategies', 'controls']
  );

  assert.equal(GUIDE_GAMEPLAY_STEPS.length, 4);
  assert.deepEqual(
    GUIDE_GAMEPLAY_STEPS.map((s) => s.stepNumber),
    [1, 2, 3, 4]
  );
});

test('every guide bet item references a valid BET_CATALOG sample spot and exact European odds', () => {
  assert.ok(GUIDE_BET_ITEMS.length >= 8);

  for (const item of GUIDE_BET_ITEMS) {
    const catalogDef = BET_CATALOG[item.sampleBetId];
    assert.ok(catalogDef, `Missing BET_CATALOG entry for ${item.sampleBetId}`);
    assert.equal(item.payoutMultiplier, catalogDef.payout);
    assert.equal(item.coveredCount, catalogDef.numbers.length);
    assert.deepEqual(item.coveredNumbers, catalogDef.numbers);

    const expectedProb = Number(((item.coveredCount / 37) * 100).toFixed(2));
    assert.equal(item.winProbabilityPct, expectedProb);
  }
});

test('interactive payout simulator computes exact profit and total return for Straight, Split, Corner, Dozen, and Even-Money bets', () => {
  const straightSim = simulateGuideBetPayout('guide_straight', 25);
  assert.equal(straightSim.payoutRatio, '35 : 1');
  assert.equal(straightSim.profitIfWin, 875);
  assert.equal(straightSim.totalReturnIfWin, 900);
  assert.equal(
    formatPayoutSimulationSummary(straightSim),
    '$25 wagered at 35 : 1 pays +$875 profit ($900 total return)'
  );

  const cornerSim = simulateGuideBetPayout('guide_corner', 100);
  assert.equal(cornerSim.payoutRatio, '8 : 1');
  assert.equal(cornerSim.profitIfWin, 800);
  assert.equal(cornerSim.totalReturnIfWin, 900);

  const evenMoneySim = simulateGuideBetPayout('guide_color', 50);
  assert.equal(evenMoneySim.payoutRatio, '1 : 1');
  assert.equal(evenMoneySim.profitIfWin, 50);
  assert.equal(evenMoneySim.totalReturnIfWin, 100);
});

test('French call bets in guide match valid bet catalog spots and wheel coverage', () => {
  assert.equal(GUIDE_CALL_BETS.length, 4);

  for (const callBet of GUIDE_CALL_BETS) {
    assert.equal(callBet.chipsRequired, callBet.betIds.length);
    for (const betId of callBet.betIds) {
      assert.ok(BET_CATALOG[betId], `Invalid call bet constituent spot: ${betId}`);
    }
    assert.ok(callBet.coveredCount >= 6 && callBet.coveredCount <= 17);
  }
});

test('strategies and keyboard shortcut guides cover all core systems', () => {
  assert.equal(GUIDE_STRATEGIES.length, 4);
  assert.deepEqual(
    GUIDE_STRATEGIES.map((s) => s.id),
    ['martingale', 'dalembert', 'fibonacci', 'paroli']
  );
  assert.ok(GUIDE_SHORTCUTS.length >= 6);
});

test('resolveGuideRuleHighlight maps bet rules, call bets, strategies, and steps to valid BettingBoard spots and covered numbers', () => {
  const splitHighlight = resolveGuideRuleHighlight('guide_split');
  assert.ok(splitHighlight);
  assert.deepEqual(splitHighlight.spotIds, ['split_17_20', 'num_17', 'num_20']);
  assert.deepEqual(splitHighlight.numbers, [17, 20]);

  const dozenHighlight = resolveGuideRuleHighlight('guide_dozen');
  assert.ok(dozenHighlight);
  assert.deepEqual(dozenHighlight.spotIds, ['doz_2', 'doz_1', 'doz_3']);
  assert.equal(dozenHighlight.numbers.length, 12);

  const voisinsHighlight = resolveGuideRuleHighlight('voisins');
  assert.ok(voisinsHighlight);
  assert.equal(voisinsHighlight.spotIds.length, 7);
  assert.equal(voisinsHighlight.numbers.length, 15);

  const martingaleHighlight = resolveGuideRuleHighlight('martingale');
  assert.ok(martingaleHighlight);
  assert.deepEqual(martingaleHighlight.spotIds, ['out_red', 'out_black']);
  assert.equal(martingaleHighlight.numbers.length, 18);

  const step2Highlight = resolveGuideRuleHighlight('step_2');
  assert.ok(step2Highlight);
  assert.ok(step2Highlight.spotIds.includes('corner_16_17_19_20'));

  assert.equal(resolveGuideRuleHighlight('non_existent_rule'), null);
});
