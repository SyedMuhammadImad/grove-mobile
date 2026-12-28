import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { UsageController, usageInsights, usageRangeChanged, usageReplyIsCurrent } from '../src/usageInsights';
import { sessionInsights, tagInsights } from '../src/sessionInsights';
import type { Tree } from '../src/engine';

test('authorized usage is sorted and bad app samples are excluded', () => {
  const now = new Date(2026, 11, 22, 12).getTime();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const result = usageInsights({ authorized: true, start: start.getTime(), end: now, apps: [
    { id: 'b', name: 'B', milliseconds: 120_000 }, { id: 'a', name: 'A', milliseconds: 300_000 },
    { id: 'bad', name: 'Bad', milliseconds: -1 }, { id: 'huge', name: 'Huge', milliseconds: Infinity },
  ] }, 1, now);
  assert.deepEqual(result?.report.apps.map(app => app.id), ['a', 'b']);
  assert.equal(result?.report.apps.reduce((sum, app) => sum + app.milliseconds, 0), 420_000);
});

test('same usage range is a no-op; duplicate IDs cannot inflate totals', () => {
  assert.equal(usageRangeChanged(1, 1), false);
  assert.equal(usageRangeChanged(1, 7), true);
  assert.equal(usageReplyIsCurrent(4, 4), true);
  assert.equal(usageReplyIsCurrent(3, 4), false);
  const now = new Date(2026, 11, 22, 12).getTime();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const result = usageInsights({ authorized: true, start: start.getTime(), end: now, apps: [
    { id: 'a', name: 'A', milliseconds: 120_000 }, { id: 'a', name: 'A', milliseconds: 120_000 },
  ] }, 1, now);
  assert.equal(result?.report.apps.length, 1);
  assert.equal(result?.report.apps[0].milliseconds, 120_000);
});

test('native local calendar window rejects wrong range and a prior-day reply at midnight', () => {
  const now = new Date(2026, 11, 22, 12).getTime();
  const today = new Date(2026, 11, 22).getTime();
  const base = { authorized: true, start: today, end: now, apps: [] };
  assert.ok(usageInsights(base, 1, now));
  assert.equal(usageInsights(base, 7, now), null);
  assert.ok(usageInsights({ ...base, end: today }, 1, today));
  assert.equal(usageInsights({ ...base, start: new Date(2026, 11, 21).getTime(), end: today - 1 }, 1, today + 1), null);
});

test('local seven-day boundaries allow DST calendar days', () => {
  const code = `import {usageInsights} from './src/usageInsights.ts'; const now=new Date(2026,2,8,12).getTime(); const start=new Date(2026,2,2).getTime(); console.log(Boolean(usageInsights({authorized:true,start,end:now,apps:[]},7,now)));`;
  const result = spawnSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', code], { encoding: 'utf8', env: { ...process.env, TZ: 'America/New_York', FORCE_COLOR: '0' } });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), 'true');
});

test('controller ignores stale success and error across range/day and distinguishes denial', async () => {
  const now = new Date(2026, 11, 22, 12).getTime(), day = new Date(now).toDateString();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const valid = { authorized: true, start: start.getTime(), end: now, apps: [] };
  let resolveOld!: (value: unknown) => void;
  let rejectOld!: (reason: Error) => void;
  const first = new Promise<unknown>((resolve, reject) => { resolveOld = resolve; rejectOld = reject; });
  const states: string[] = [];
  const controller = new UsageController(1, day, state => states.push(state.status));
  const pending = controller.read(1, day, () => first, () => now);
  assert.equal(controller.state.status, 'loading');
  assert.equal(usageRangeChanged(controller.state.range, 1), false);
  controller.invalidate(7, day);
  resolveOld(valid); await pending;
  assert.equal(controller.state.status, 'loading');
  const denied = await controller.read(7, day, async () => ({ authorized: false }), () => now);
  assert.equal(controller.state.status, 'denied');
  controller.invalidate(1, 'next day');
  assert.equal(controller.state.status, 'loading');
  await controller.read(1, day, async () => valid, () => now);
  assert.equal(controller.state.status, 'authorized');
  const stale = new Promise<unknown>((_, reject) => { rejectOld = reject; });
  const staleRead = controller.read(1, day, () => stale, () => now);
  await controller.read(1, day, async () => valid, () => now);
  rejectOld(new Error('old')); await staleRead;
  assert.equal(controller.state.status, 'authorized');
  assert.ok(states.includes('denied'));
});

test('nonempty wholly invalid authorized rows become error, empty valid rows remain authorized', async () => {
  const now = new Date(2026, 11, 22, 12).getTime(), day = new Date(now).toDateString();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const base = { authorized: true, start: start.getTime(), end: now, apps: [] };
  assert.ok(usageInsights(base, 1, now));
  const controller = new UsageController(1, day, () => {});
  await controller.read(1, day, async () => ({ ...base, apps: [{ id: 'x', name: 'X', milliseconds: -1 }] }), () => now);
  assert.equal(controller.state.status, 'error');
  await controller.read(1, day, async () => base, () => now);
  assert.equal(controller.state.status, 'authorized');
});

test('revoked, malformed and stale usage cannot appear as an authorized report', () => {
  const now = new Date(2026, 11, 22, 12).getTime();
  const base = { authorized: true, start: new Date(2026, 11, 22).getTime(), end: now, apps: [] };
  assert.ok(usageInsights(base, 1, now));
  assert.equal(usageInsights({ ...base, authorized: false }, 1, now), null);
  assert.equal(usageInsights({ ...base, end: now - 11 * 60_000 }, 1, now), null);
  assert.equal(usageInsights({ ...base, end: now + 2 * 60_000 }, 1, now), null);
  assert.equal(usageInsights({ ...base, start: NaN }, 1, now), null);
  assert.equal(usageInsights({ ...base, apps: null }, 1, now), null);
});

test('focus session totals respect completion time, date, tag and species', () => {
  const now = new Date(2026, 11, 22, 12).getTime();
  const make = (id: string, finishedAt: number, tag: string, species: Tree['species'], outcome: Tree['outcome']): Tree =>
    ({ id, startedAt: finishedAt - 25 * 60_000, endsAt: finishedAt, finishedAt, minutes: 25, tag, species, outcome });
  const trees = [make('a', now - 1, 'Study', 'oak', 'grown'), make('b', now, 'Work', 'pine', 'withered'), make('future', now + 1, 'Study', 'oak', 'grown')];
  const result = sessionInsights(trees, { now, since: now - 60_000, until: now + 60_000, tag: 'Study', species: 'oak', day: null });
  assert.deepEqual(result.selected.map(tree => tree.id), ['a']);
  assert.equal(result.designs.find(row => row.species === 'oak')?.minutes, 25);
});

test('large filtered histories retain one correct summary per tag', () => {
  const sample: Tree = { id: 'sample', startedAt: 0, endsAt: 300_000, finishedAt: 300_000, minutes: 5, tag: 'Study', species: 'oak', outcome: 'grown' };
  const history = Array.from({ length: 10_000 }, (_, i): Tree => ({ ...sample, id: String(i), tag: i % 2 ? 'Work' : 'Study', outcome: i % 4 ? 'grown' : 'withered' }));
  const totals = tagInsights(history);
  assert.deepEqual(totals.map(row => [row.name, row.minutes, row.grown, row.total]), [
    ['Work', 25_000, 5_000, 5_000], ['Study', 12_500, 2_500, 5_000],
  ]);
});
