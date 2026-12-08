import test from 'node:test';
import assert from 'node:assert/strict';
import { IDOL_IDS } from '../data.js';
import { dailyFortune, makeTourRun, getTourWave, localDateKey } from '../journey.js';

test('dailyFortune is deterministic per date and returns valid lucky idol color', () => {
  const a = dailyFortune('2026-12-02');
  const b = dailyFortune('2026-12-02');
  assert.deepEqual(a, b);
  assert.equal(a.dateKey, '2026-12-02');
  assert.ok(IDOL_IDS.includes(a.luckyIdolId));
  assert.ok(a.luck >= 65 && a.luck <= 99);
  assert.ok(a.weekdayTheme && a.weekdayTheme.name.length > 0);
});

test('makeTourRun and getTourWave produce deterministic escalating waves', () => {
  const run1 = makeTourRun({ dateKey: '2026-12-02', nonce: 'test-seed' });
  const run2 = makeTourRun({ dateKey: '2026-12-02', nonce: 'test-seed' });
  assert.equal(run1.seed, run2.seed);

  const w0 = getTourWave(0, run1);
  const w1 = getTourWave(1, run1);
  const w2 = getTourWave(2, run1);
  assert.equal(w0.number, 1);
  assert.equal(w0.isBossWave, false);
  assert.equal(w1.isBossWave, true);
  assert.ok(w1.boss && w1.boss.hp > 0);
  assert.ok(w2.baseSpeed > w0.baseSpeed);
});

test('localDateKey formats YYYY-MM-DD', () => {
  const key = localDateKey(new Date(2026, 11, 2));
  assert.equal(key, '2026-12-02');
});
