import { test } from 'node:test';
import assert from 'node:assert/strict';
import { binScores, cuqScore, fmt } from '../src/lib/cuq.ts';

const answers = (odd: number, even: number) =>
  Object.fromEntries(Array.from({ length: 16 }, (_, i) => [i + 1, (i + 1) % 2 ? odd : even]));

test('official worked example from the CUQ usage guide gives 79.7', () => {
  const values = [4, 4, 5, 1, 4, 4, 5, 1, 4, 1, 4, 1, 3, 2, 5, 1];
  const map = Object.fromEntries(values.map((v, i) => [i + 1, v]));
  assert.equal(Math.round(cuqScore(map) * 10) / 10, 79.7);
});

test('score bounds', () => {
  assert.equal(cuqScore(answers(5, 1)), 100);
  assert.equal(cuqScore(answers(1, 5)), 0);
  assert.equal(cuqScore(answers(3, 3)), 50);
});

test('binScores groups into ten bins, 100 in the last', () => {
  const bins = binScores([{ score: 0, count: 1 }, { score: 79.69, count: 2 }, { score: 100, count: 3 }]);
  assert.deepEqual(bins, [1, 0, 0, 0, 0, 0, 0, 2, 0, 3]);
});

test('fmt uses a comma and a dash for missing values', () => {
  assert.equal(fmt(79.6875), '79,7');
  assert.equal(fmt(null), '—');
});
