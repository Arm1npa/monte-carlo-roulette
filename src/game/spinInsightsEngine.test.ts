import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSpinInsights, sortInsightItems } from './spinInsightsEngine';
import { WHEEL_NUMBERS } from './rouletteEngine';

test('computeSpinInsights handles empty session history cleanly', () => {
  const data = computeSpinInsights([]);
  assert.equal(data.totalSpins, 0);
  assert.equal(data.expectedCount, 0);
  assert.equal(data.maxCount, 0);
  assert.equal(data.uniqueHitCount, 0);
  assert.equal(data.items.length, 37);
  assert.equal(data.hotTop3.length, 0);
  assert.equal(data.coldBottom3.length, 0);
  assert.ok(data.items.every((item) => item.tier === 'neutral' && item.count === 0));
});

test('computeSpinInsights keeps hotTop3 and coldBottom3 disjoint on short sessions', () => {
  const data = computeSpinInsights([17, 0]);
  assert.equal(data.totalSpins, 2);
  assert.equal(data.uniqueHitCount, 2);
  assert.deepEqual(
    data.hotTop3.map((i) => i.number),
    [17, 0]
  );
  assert.equal(data.coldBottom3.length, 3);
  const hotSet = new Set(data.hotTop3.map((i) => i.number));
  for (const cold of data.coldBottom3) {
    assert.equal(hotSet.has(cold.number), false);
    assert.equal(cold.count, 0);
    assert.equal(cold.tier, 'cold');
  }
});

test('computeSpinInsights accurately ranks Top 3 Hot and Bottom 3 Cold across full session history', () => {
  // Ordered newest-first:
  // 17 appears 5 times, 32 appears 4 times, 0 appears 3 times, 23 appears 2 times, 8 appears 1 time.
  // All other numbers (including 1, 2, 3...) have 0 hits.
  const history = [
    17, 32, 0, 17, 23, 32, 17, 0, 8, 17, 32, 23, 0, 32, 17,
  ];
  const data = computeSpinInsights(history);

  assert.equal(data.totalSpins, 15);
  assert.equal(data.maxCount, 5);
  assert.equal(data.uniqueHitCount, 5);
  assert.equal(
    data.items.reduce((acc, item) => acc + item.count, 0),
    15
  );

  assert.deepEqual(
    data.hotTop3.map((i) => ({ n: i.number, count: i.count, rank: i.hotRank, tier: i.tier })),
    [
      { n: 17, count: 5, rank: 1, tier: 'hot' },
      { n: 32, count: 4, rank: 2, tier: 'hot' },
      { n: 0, count: 3, rank: 3, tier: 'hot' },
    ]
  );

  // Numbers 1, 2, 3 have 0 hits and never seen (longest drought, lowest numeric tie-break)
  assert.deepEqual(
    data.coldBottom3.map((i) => ({ n: i.number, count: i.count, rank: i.coldRank, tier: i.tier })),
    [
      { n: 1, count: 0, rank: 1, tier: 'cold' },
      { n: 2, count: 0, rank: 2, tier: 'cold' },
      { n: 3, count: 0, rank: 3, tier: 'cold' },
    ]
  );

  // Confirm matching items in main 37-element array carry exact hot/cold tiers
  assert.equal(data.items[17].tier, 'hot');
  assert.equal(data.items[17].hotRank, 1);
  assert.equal(data.items[1].tier, 'cold');
  assert.equal(data.items[1].coldRank, 1);
  assert.equal(data.items[23].tier, 'neutral');
});

test('sortInsightItems orders correctly for numeric, frequency, and wheel modes', () => {
  const history = [36, 36, 36, 7, 7, 0];
  const data = computeSpinInsights(history);

  const numeric = sortInsightItems(data.items, 'numeric');
  assert.equal(numeric[0].number, 0);
  assert.equal(numeric[36].number, 36);

  const byFreq = sortInsightItems(data.items, 'frequency');
  assert.deepEqual(
    byFreq.slice(0, 3).map((i) => i.number),
    [36, 7, 0]
  );
  // Cold Bottom 3 (#3, #2, #1) sit cleanly at the far right of the frequency chart
  assert.deepEqual(
    byFreq.slice(-3).map((i) => i.coldRank),
    [3, 2, 1]
  );

  const byWheel = sortInsightItems(data.items, 'wheel');
  assert.deepEqual(
    byWheel.map((i) => i.number),
    [...WHEEL_NUMBERS]
  );
});
