import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getStats, initialState, parseSaved, Tree } from '../src/engine';

test('10,000-session history survives migration and aggregates without truncation', () => {
  const now = new Date(2026, 9, 19, 12).getTime();
  const trees: Tree[] = Array.from({ length: 10_000 }, (_, i) => ({
    id: `long-history-${i}`, startedAt: now - i * 1800_000 - 1500_000,
    endsAt: now - i * 1800_000, finishedAt: now - i * 1800_000,
    minutes: 25, species: 'oak', tag: 'Study', outcome: 'grown',
  }));
  const restored = parseSaved(JSON.stringify({ ...initialState(), trees }));
  assert.equal(restored.trees.length, 10_000);
  const stats = getStats(restored.trees, now);
  assert.equal(stats.total, 250_000);
  assert.equal(stats.grown.length, 10_000);
});
