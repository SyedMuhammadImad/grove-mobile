import { test } from 'node:test';
import assert from 'node:assert/strict';
import { achievements, earnedCoins, exportBackup, getStats, importBackup, initialState, parseSaved, reduce, wallet, type GroveState, type Tree } from '../src/engine';
import { sessionInsights } from '../src/sessionInsights';
import { syncProgress } from '../src/syncProgress';

const now = new Date(2026, 9, 25, 12).getTime();
const grow = (state = initialState(), id = 'free-boost') => {
  const active = reduce(state, { type: 'start', id, now: now - 25 * 60_000 });
  return reduce(active, { type: 'tick', now });
};

test('new focus earns the free 3x bonus once; old forests and active sessions keep their original rate', () => {
  const done = grow();
  assert.equal(earnedCoins(done.trees[0]), 75);
  assert.equal(wallet(done), 75);
  assert.equal(getStats(done.trees, now).total, 25, 'Boosted coins never inflate minutes');
  assert.equal(wallet(reduce(done, { type: 'tick', now: now + 1 })), 75);
  const legacy = { ...done.trees[0] }; delete legacy.coinMultiplier;
  assert.equal(wallet({ ...initialState(), trees: [legacy] }), 25);
  const olderActive = reduce(initialState(), { type: 'start', id: 'legacy-active', now: now - 25 * 60_000 });
  delete olderActive.active!.coinMultiplier;
  assert.equal(wallet(reduce(parseSaved(JSON.stringify(olderActive)), { type: 'tick', now })), 25);
  assert.equal(earnedCoins({ ...done.trees[0], outcome: 'withered' }), 0);
  assert.deepEqual(parseSaved(JSON.stringify(done)), done);
});

test('coin multiplier is immutable across reflections, duplicate merges and cloud CAS retries', async () => {
  let state = grow();
  state = reduce(state, { type: 'edit-tree', id: 'free-boost', tag: 'Work', note: 'Done', now: now + 1 });
  assert.equal(wallet(importBackup(state, exportBackup(state))), 75);
  const old = { ...state, trees: [{ ...state.trees[0], coinMultiplier: 1 as const }] };
  assert.throws(() => importBackup(state, exportBackup(old)), /Conflicting/);
  let attempts = 0;
  const synced = await syncProgress(state, { read: async () => ({ revision: 1, progress: JSON.parse(exportBackup(state)) }), save: async () => ++attempts === 1 ? 0 : 2 });
  assert.equal(wallet(synced), 75); assert.equal(attempts, 2);
  for (const bad of [0, 2, 4, -1, '3', null, {}]) {
    assert.throws(() => parseSaved(JSON.stringify({ ...state, trees: [{ ...state.trees[0], coinMultiplier: bad }] })), /validated/);
  }
});

test('boost works for stopwatch, overtime and shared focus; failed sessions never earn bonus coins', () => {
  for (const mode of ['stopwatch', 'countdown'] as const) {
    let state = reduce(initialState(), { type: 'choose', mode, extendTimer: true, minutes: 5 });
    state = reduce(state, { type: 'start', id: mode, now: now - 7 * 60_000 });
    assert.equal(wallet(reduce(state, { type: 'finish', now })), 21);
    assert.equal(wallet(reduce(state, { type: 'abandon', now })), 0);
  }
  const room = reduce(initialState(), { type: 'start', id: 'room', roomId: 'room-id', now: now - 25 * 60_000 });
  assert.equal(wallet(reduce(room, { type: 'room-result', id: 'room-id', outcome: 'grown', now })), 75);
  assert.equal(wallet(reduce(room, { type: 'room-result', id: 'room-id', outcome: 'withered', now })), 0);
});

test('pause can be disabled before focus and cannot be re-enabled during a commitment', () => {
  const old: Record<string, unknown> = { ...initialState() }; delete old.allowPause;
  assert.equal(parseSaved(JSON.stringify(old)).allowPause, true);
  let state = reduce(initialState(), { type: 'choose', allowPause: false });
  assert.equal(parseSaved(JSON.stringify(state)).allowPause, false);
  state = reduce(state, { type: 'start', id: 'no-pause', now });
  assert.equal(reduce(state, { type: 'pause', now: now + 1000 }), state);
  assert.equal(reduce(state, { type: 'choose', allowPause: true }), state);
  for (const bad of [null, 0, 'false', {}]) assert.throws(() => parseSaved(JSON.stringify({ ...initialState(), allowPause: bad })), /preferences/);
  const merged = importBackup({ ...initialState(), allowPause: false }, exportBackup(initialState()));
  assert.equal(merged.allowPause, false);
});

test('future history stays stored but cannot inflate totals, streaks, milestones or filtered design analytics', () => {
  const past = grow().trees[0];
  const future: Tree = { ...past, id: 'future', startedAt: now + 1000, endsAt: now + 1501_000, finishedAt: now + 1501_000, species: 'pine' };
  const history = [future, { ...past, id: 'failed', outcome: 'withered' as const, finishedAt: now - 1 }, past];
  const state: GroveState = { ...initialState(), trees: [future] };
  assert.equal(parseSaved(JSON.stringify(state)).trees.length, 1);
  assert.equal(getStats([future], now).total, 0);
  assert.ok(achievements([future], now).every(a => !a.earned));
  assert.equal(getStats(history, now).total, 25);
  const insights = sessionInsights(history, { now, since: now - 24 * 3600_000, until: now + 24 * 3600_000, tag: null, species: null, day: null });
  assert.deepEqual(insights.designs, [{ species: 'oak', minutes: 25, grown: 1, withered: 1 }]);
  assert.equal(insights.selected.length, 2);
  assert.equal(sessionInsights(history, { now: future.finishedAt, since: 0, until: Infinity, tag: 'Study', species: 'pine', day: null }).selected.length, 1);
  assert.equal(sessionInsights(history, { now, since: 0, until: Infinity, tag: 'Work', species: null, day: null }).designs.length, 0);
});
