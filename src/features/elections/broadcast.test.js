import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BROADCAST_MS, tallyFrame } from './broadcast-rules.js';

test('televised batches reveal a monotonic count and match the engine result at one minute', () => {
  const candidates = [{ name: 'A', votes: 501 }, { name: 'B', votes: 499 }];
  assert.equal(tallyFrame(candidates, 0).total, 0);
  assert.ok(tallyFrame(candidates, 45_000).total > tallyFrame(candidates, 15_000).total);
  assert.ok(tallyFrame(candidates, 59_999).progress < 1);
  const final = tallyFrame(candidates, BROADCAST_MS);
  assert.equal(final.total, 1000);
  assert.equal(final.progress, 1);
  assert.equal(final.rows[0].share, 0.501);
});

test('partial counts are independent of candidate array order', () => {
  const candidates = [{ name: 'Camila', votes: 1000 }, { name: 'Luis', votes: 1000 }];
  assert.deepEqual(tallyFrame(candidates, 30_000), tallyFrame([...candidates].reverse(), 30_000));
  const before = tallyFrame(candidates, 15_000);
  const after = tallyFrame(candidates, 45_000);
  for (const row of before.rows) assert.ok(after.rows.find(other => other.name === row.name).counted >= row.counted);
});


test('named counting units reconcile with candidate totals throughout the broadcast', () => {
  const candidates = [{ name: 'A', votes: 301 }, { name: 'B', votes: 699 }];
  const units = ['Centro', 'Norte', 'Sur'];
  for (const tick of [0, 15000, 30000, 45000, 60000]) {
    const frame = tallyFrame(candidates, tick, units);
    assert.equal(frame.units.reduce((sum, unit) => sum + unit.counted, 0), frame.total);
    assert.equal(frame.units.reduce((sum, unit) => sum + unit.votes, 0), 1000);
    assert.ok(frame.units.every(unit => unit.counted <= unit.votes));
  }
});
