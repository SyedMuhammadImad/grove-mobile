import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, reduce, remaining, clock, parseSaved, getStats, dayKey } from '../src/engine';

const start = () => reduce(initialState(), { type: 'start', now: 1000, id: 'first' });
test('finishes exactly once after suspension, even after repeated ticks or abandon', () => {
  const a = start(); const end = a.active!.endsAt;
  assert.equal(reduce(a, { type: 'tick', now: end - 1 }), a);
  const done = reduce(a, { type: 'tick', now: end + 3600_000 });
  assert.equal(done.active, null);
  assert.equal(done.trees[0].finishedAt, end);
  assert.equal(done.trees[0].outcome, 'grown');
  assert.equal(reduce(done, { type: 'tick', now: end + 1 }), done);
  assert.equal(reduce(done, { type: 'abandon', now: end + 2 }).trees.length, 1);
});
test('giving up does not grant a tree or focus credit', () => {
  const a = reduce(start(), { type: 'abandon', now: 61_000 });
  assert.equal(a.trees[0].outcome, 'withered');
  assert.equal(getStats(a.trees, 61_000).total, 0);
});
test('completion wins a cancel-at-deadline race', () => {
  const a = start(); assert.equal(reduce(a, { type: 'abandon', now: a.active!.endsAt }).trees[0].outcome, 'grown');
});
test('rapid repeated starts and edits cannot replace an active session', () => {
  const a = start();
  assert.equal(reduce(a, { type: 'start', now: 2000, id: 'second' }), a);
  assert.equal(reduce(a, { type: 'choose', minutes: 60, species: 'pine' }), a);
});
test('rehydrated active session settles from saved deadline', () => {
  const a = parseSaved(JSON.stringify(start()));
  const done = reduce(a, { type: 'tick', now: a.active!.endsAt });
  assert.equal(done.trees.length, 1);
  assert.deepEqual(parseSaved(JSON.stringify(done)), done);
});
test('remaining is clamped on backward clock changes and rounds up', () => {
  const a = start().active!;
  assert.equal(remaining(a, -10000), 1500);
  assert.equal(remaining(a, a.endsAt - 1), 1);
  assert.equal(remaining(a, a.endsAt + 10), 0);
  assert.equal(clock(1500), '25:00');
});
test('invalid duration and nonfinite ticks cannot produce rewards', () => {
  for (const minutes of [-1, 0, 4, 181, NaN, Infinity, 5.5]) {
    assert.equal(reduce(initialState(), { type: 'choose', minutes }).minutes, 25);
  }
  const a = start(); assert.equal(reduce(a, { type: 'tick', now: Infinity }), a);
});
test('corrupt, future-schema, forged-duration and duplicate data are rejected without reset', () => {
  assert.deepEqual(parseSaved(null), initialState());
  for (const raw of ['{', '{}', JSON.stringify({ ...initialState(), version: 2 }),
    JSON.stringify({ ...start(), active: { ...start().active, minutes: 0 } })]) assert.throws(() => parseSaved(raw));
  const done = reduce(start(), { type: 'tick', now: start().active!.endsAt });
  assert.throws(() => parseSaved(JSON.stringify({ ...done, trees: [...done.trees, ...done.trees] })));
  assert.throws(() => parseSaved(JSON.stringify({ ...done, active: start().active })));
});
test('statistics use local completion dates and keep yesterday streak alive', () => {
  const now = new Date(2026, 9, 19, 12).getTime();
  const trees = [1, 2].map((days, i) => {
    const end = new Date(2026, 9, 19 - days, 12).getTime();
    const a = reduce(initialState(), { type: 'start', now: end - 1500_000, id: String(i) });
    return reduce(a, { type: 'tick', now: end }).trees[0];
  });
  const s = getStats(trees, now);
  assert.equal(s.streak, 2); assert.equal(s.today, 0); assert.equal(s.total, 50);
  assert.equal(s.week.reduce((n, d) => n + d.minutes, 0), 50);
  assert.equal(dayKey(now), '2026-10-19');
});

test('clock rollback after a pause cannot corrupt saved stopwatch or extended focus history', () => {
  for (const mode of ['stopwatch', 'countdown'] as const) {
    const configured = reduce(initialState(), { type: 'choose', mode, extendTimer: mode === 'countdown' });
    let state = reduce(configured, { type: 'start', now: 1_000_000, id: mode });
    state = reduce(state, { type: 'pause', now: 1_060_000 });
    state = reduce(state, { type: 'resume', now: 1_120_000 });
    const abandoned = reduce(state, { type: 'abandon', now: 990_000 });
    assert.equal(abandoned.active, null);
    assert.equal(abandoned.trees[0].outcome, 'withered');
    assert.equal(abandoned.trees[0].elapsedMs, 0);
    assert.deepEqual(parseSaved(JSON.stringify(abandoned)), abandoned);
    assert.equal(reduce(abandoned, { type: 'tick', now: 2_000_000 }).trees.length, 1);
  }
});
