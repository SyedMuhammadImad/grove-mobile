import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportBackup, extending, GroveState, importBackup, initialState, overtimeSeconds, parseSaved, reduce, remaining, targetDeadline, unlocked, wallet } from '../src/engine';
import { seasonAt, seasonTrack } from '../src/seasons';
import { cloudProgress, progressKey, syncProgress } from '../src/syncProgress';
import { soundLevels } from '../src/catalog';
import { boundedFetch } from '../src/network';
import { guardedCommit } from '../src/guardedCommit';
import { NotificationCoordinator } from '../src/notificationCoordinator';
const now = new Date(2026, 9, 20, 12).getTime();
const start = (patch: Partial<GroveState> = {}, id = 'one', at = now) => reduce({ ...initialState(), ...patch }, { type: 'start', id, now: at });
const done = (id: string, minutes = 25, at = now) => { const state = start({ minutes }, id, at); return reduce(state, { type: 'tick', now: state.active!.endsAt }); };
const roundtrip = (s: GroveState) => assert.deepEqual(parseSaved(JSON.stringify(s)), s);

test('overtime display freezes during a pause and finishing excludes every paused second', () => {
  let s = start({ extendTimer: true, minutes: 5 });
  s = reduce(s, { type: 'pause', now: now + 360_000 });
  assert.equal(extending(s.active!, now + 360_000), true);
  assert.equal(overtimeSeconds(s.active!, now + 360_000), 60);
  assert.equal(overtimeSeconds(s.active!, now + 479_000), 60);
  roundtrip(s);
  const finished = reduce(s, { type: 'finish', now: now + 479_000 });
  assert.equal(finished.trees[0].outcome, 'grown');
  assert.equal(finished.trees[0].minutes, 6);
  assert.equal(finished.trees[0].elapsedMs, 360_000);
  roundtrip(finished);
});

test('pausing before the target cannot enter overtime as wall time advances', () => {
  let s = start({ extendTimer: true, minutes: 5 });
  s = reduce(s, { type: 'pause', now: now + 240_000 });
  assert.equal(extending(s.active!, now + 500_000), false);
  assert.equal(overtimeSeconds(s.active!, now + 500_000), 0);
  s = reduce(s, { type: 'tick', now: now + 600_000 });
  assert.equal(s.active?.pausedAt, undefined);
  assert.equal(extending(s.active!, now + 600_000), true);
  assert.equal(overtimeSeconds(s.active!, now + 600_000), 0);
  assert.equal(overtimeSeconds(s.active!, now + 615_000), 15);
  roundtrip(s);
});

test('extended countdown reaches target without settling; finish awards actual minutes once', () => {
  const a = start({ extendTimer: true });
  assert.equal(remaining(a.active!, now - 1_000_000), 1500);
  assert.equal(remaining(a.active!, now), 1500);
  assert.equal(reduce(a, { type: 'tick', now: now + 1500_000 }), a);
  const b = reduce(a, { type: 'finish', now: now + 1860_999 });
  assert.equal(b.trees.length, 1); assert.equal(b.trees[0].minutes, 31); assert.equal(wallet(b), 93); roundtrip(b);
  assert.equal(reduce(b, { type: 'finish', now: now + 2_000_000 }), b);
});
test('extended countdown survives restart, caps suspended time and withers early finishes', () => {
  const a = start({ extendTimer: true, minutes: 180 }); roundtrip(a);
  const b = reduce(parseSaved(JSON.stringify(a)), { type: 'tick', now: now + 2 * 86_400_000 });
  assert.equal(b.trees[0].minutes, 180); assert.equal(b.trees[0].finishedAt, now + 10_800_000); roundtrip(b);
  assert.equal(reduce(a, { type: 'finish', now: now + 300_000 }).trees[0].outcome, 'withered');
  const forged = JSON.parse(JSON.stringify(b)); forged.trees[0].elapsedMs -= 1000;
  assert.throws(() => parseSaved(JSON.stringify(forged)));
});
test('pauses do not earn overtime credit, and shared/Pomodoro sessions never extend', () => {
  let a = start({ extendTimer: true });
  a = reduce(a, { type: 'pause', now: now + 60_000 });
  a = reduce(a, { type: 'resume', now: now + 360_000 });
  assert.equal(targetDeadline(a.active!), now + 1800_000);
  const b = reduce(a, { type: 'finish', now: now + 1860_000 });
  assert.equal(b.trees[0].minutes, 26); roundtrip(b);
  assert.equal(start({ extendTimer: true, mode: 'pomodoro' }).active?.targetMinutes, undefined);
  const room = reduce({ ...initialState(), extendTimer: true }, { type: 'start', now, id: 'r', roomId: 'room', roomSpecies: 'moonflower' });
  assert.equal(room.active?.targetMinutes, undefined); assert.equal(room.active?.species, 'moonflower');
  assert.equal(unlocked(room, 'moonflower'), false); roundtrip(room);
});
test('seasonal rewards exclude failures/future/previous-quarter history and cannot be bought or claimed twice', () => {
  let state = done('a', 180); const trees = [state.trees[0]];
  for (let i = 1; i < 5; i++) trees.push(done(`a${i}`, 180, now - i * 12_000_000).trees[0]);
  state = { ...initialState(), trees };
  const track = seasonTrack(state, now + 12_000_000); assert.equal(track.minutes, 900); assert.equal(track.species, 'lantern');
  assert.equal(unlocked(state, 'lantern'), false); assert.equal(reduce(state, { type: 'buy', species: 'lantern' }), state);
  for (const tier of track.tiers) state = reduce(state, { type: 'claim', id: tier.id, now: now + 12_000_000 });
  assert.equal(unlocked(state, 'lantern'), true); assert.equal(wallet(state), 2805); roundtrip(state);
  assert.equal(reduce(state, { type: 'claim', id: track.tiers[0].id, now: now + 12_000_000 }), state);
  assert.equal(seasonTrack(state, new Date(2027, 0, 1).getTime()).minutes, 0);
  assert.equal(unlocked(state, 'lantern'), true);
  assert.equal(seasonAt(new Date(2026, 11, 31, 23, 59).getTime()).id, '2026-Q4');
  assert.equal(seasonAt(new Date(2027, 0, 1).getTime()).id, '2027-Q1');
  assert.equal(seasonTrack(done('future', 180, now + 86_400_000), now).minutes, 0);
  assert.equal(importBackup(initialState(), exportBackup(state)).claimed.length, 3);
});
test('planting rituals preserve choices, enforce limits and disappear when their tag is removed', () => {
  let s = reduce(initialState(), { type: 'tag', name: 'Thesis' });
  s = reduce(s, { type: 'choose', tag: 'Thesis', species: 'pine', minutes: 180 });
  s = reduce(s, { type: 'preset-save', id: 'p', name: 'Deep work' });
  assert.equal(reduce(s, { type: 'preset-save', id: 'p2', name: 'deep work' }), s);
  s = reduce(s, { type: 'choose', tag: 'Work', species: 'oak', minutes: 5 });
  s = reduce(s, { type: 'preset-use', id: 'p' }); assert.equal(s.tag, 'Thesis'); assert.equal(s.minutes, 180); roundtrip(s);
  s = reduce(s, { type: 'tag-remove', name: 'Thesis' }); assert.equal(s.presets.length, 0); assert.equal(s.tag, 'Study'); roundtrip(s);
  for (let i = 0; i < 9; i++) s = reduce(s, { type: 'preset-save', id: `p${i}`, name: `Ritual ${i}` });
  assert.equal(s.presets.length, 8); roundtrip(s);
});
test('session intention is immutable during focus and survives history and backup', () => {
  let s = reduce(initialState(), { type: 'note', text: 'Finish chapter 3' });
  s = reduce(s, { type: 'start', now, id: 'note' }); assert.equal(s.active?.note, 'Finish chapter 3');
  assert.equal(reduce(s, { type: 'note', text: 'Changed' }), s);
  s = reduce(s, { type: 'tick', now: s.active!.endsAt }); roundtrip(s);
  assert.equal(importBackup(initialState(), exportBackup(s)).trees[0].note, 'Finish chapter 3');
  assert.equal(reduce(initialState(), { type: 'note', text: 'a'.repeat(281) }).nextNote, '');
});
test('sync retries a concurrent remote update and retains both devices progress without duplicate rewards', async () => {
  const local = done('local'), other = done('other'); let remote = other, revision = 1, writes = 0;
  const result = await syncProgress(local, {
    read: async () => ({ revision, progress: JSON.parse(exportBackup(remote)) }),
    save: async (expected, payload: any) => {
      if (++writes === 1) { remote = importBackup(remote, exportBackup(done('third'))); revision++; return 0; }
      assert.equal(expected, 2); remote = parseSaved(JSON.stringify(payload.state)); return ++revision;
    },
  });
  assert.equal(result.trees.length, 3); assert.equal(wallet(result), 225); assert.equal(writes, 2);
  assert.equal(progressKey(result), progressKey(remote));
});
test('sync failures, malformed revisions and conflicting records never overwrite local progress', async () => {
  const local = done('local'), before = JSON.stringify(local);
  await assert.rejects(() => syncProgress(local, { read: async () => null, save: async () => 0 }), /Another device/);
  await assert.rejects(() => syncProgress(local, { read: async () => { throw new Error('offline'); }, save: async () => 1 }), /offline/);
  await assert.rejects(() => syncProgress(local, { read: async () => ({ revision: NaN, progress: {} }), save: async () => 1 }), /revision/);
  const conflict = JSON.parse(exportBackup(local)); conflict.state.trees[0].tag = 'Work';
  await assert.rejects(() => syncProgress(local, { read: async () => ({ revision: 1, progress: conflict }), save: async () => { throw new Error('must not upload'); } }), /Conflicting/);
  assert.equal(JSON.stringify(local), before);
});

test('sync stops before upload when consent or account changes during cloud read', async () => {
  const local = done('local'); let allowed = true, writes = 0;
  await assert.rejects(() => syncProgress(local, {
    read: async () => { allowed = false; return null; },
    save: async () => { writes++; return 1; },
  }, () => { if (!allowed) throw new Error('consent changed'); }), /consent changed/);
  assert.equal(writes, 0);
  assert.equal(local.trees.length, 1);
});

test('cloud payload contains progress and completed notes, never local preferences or draft notes', async () => {
  const local = { ...done('private'), nextNote: 'private draft', windows: [{ id: 'quiet', name: 'My schedule', days: [1], start: 540, end: 600, enabled: true }], presets: [{ id: 'p', name: 'Private preset', minutes: 25, species: 'oak' as const, tag: 'Study', mode: 'countdown' as const }] };
  local.trees[0].note = 'completed note';
  const payload = cloudProgress(local);
  assert.equal(payload.state.trees[0].note, 'completed note');
  assert.equal(payload.state.nextNote, '');
  assert.deepEqual(payload.state.windows, []);
  assert.deepEqual(payload.state.presets, []);
  assert.equal(exportBackup(local).includes('private draft'), true);
  let uploaded: unknown;
  await syncProgress(local, { read: async () => null, save: async (_revision, value) => { uploaded = value; return 1; } });
  assert.deepEqual((uploaded as typeof payload).state, payload.state);
});

test('failed cloud write leaves local preferences and progress untouched', async () => {
  const local = { ...done('local'), nextNote: 'keep this draft' }, before = JSON.stringify(local);
  await assert.rejects(() => syncProgress(local, { read: async () => null, save: async () => { throw new Error('write failed'); } }), /write failed/);
  assert.equal(JSON.stringify(local), before);
});

test('deferred local merge write restores prior forest when account consent changes before publish', async () => {
  let finishWrite!: () => void;
  const pending = new Promise<void>(resolve => { finishWrite = resolve; });
  const prior = { value: 'local' }, merged = { value: 'other account' };
  let durable = prior, allowed = true, writes = 0;
  const commit = guardedCommit(prior, merged, async value => { durable = value; if (++writes === 1) await pending; }, () => { if (!allowed) throw new Error('consent changed'); });
  allowed = false; finishWrite();
  await assert.rejects(commit, /consent changed/);
  assert.equal(durable, prior);
  assert.equal(writes, 2);
});

test('failed guarded write restores a possibly partial local merge', async () => {
  const prior = { value: 'local' }, merged = { value: 'remote' };
  let durable = prior, writes = 0;
  await assert.rejects(() => guardedCommit(prior, merged, async value => { durable = value; if (++writes === 1) throw new Error('disk write failed'); }, () => undefined), /disk write failed/);
  assert.equal(durable, prior);
  assert.equal(writes, 2);
});

test('guarded merge publishes synchronously with the final consent check', async () => {
  const prior = { value: 'local' }, merged = { value: 'remote' };
  let allowed = true, checks = 0, published: typeof prior | null = null;
  await guardedCommit(prior, merged, async () => undefined, () => {
    assert.equal(allowed, true);
    if (++checks === 2) queueMicrotask(() => { allowed = false; });
  }, value => { assert.equal(allowed, true); published = value; });
  assert.equal(checks, 2);
  assert.equal(published, merged);
  assert.equal(allowed, false);
});

test('guarded merge retries restoring prior progress after a transient restore failure', async () => {
  const prior = { value: 'local' }, merged = { value: 'remote' };
  let durable = prior, writes = 0;
  await assert.rejects(() => guardedCommit(prior, merged, async value => {
    writes++;
    if (writes === 2) throw new Error('restore failed once');
    durable = value;
    if (writes === 1) throw new Error('merge failed');
  }, () => undefined), /merge failed/);
  assert.equal(writes, 3);
  assert.equal(durable, prior);
});

test('ordinary commits save then publish without attempting cloud restore', async () => {
  const prior = { value: 'local' }, merged = { value: 'updated' };
  const events: string[] = [];
  await guardedCommit(prior, merged, async value => { events.push(`save ${value.value}`); }, undefined, value => { events.push(`publish ${value.value}`); });
  assert.deepEqual(events, ['save updated', 'publish updated']);
  await assert.rejects(() => guardedCommit(prior, merged, async value => { events.push(`failed ${value.value}`); throw new Error('write failed'); }), /write failed/);
  assert.deepEqual(events, ['save updated', 'publish updated', 'failed updated']);
});

test('sound mixer preserves legacy volume, layers independently and rejects corrupt saved levels', () => {
  assert.deepEqual(soundLevels('rain', .4, {}), { rain: .4, brook: 0, night: 0, warmth: 0, ocean: 0, wind: 0, fire: 0, bells: 0 });
  let s = reduce(initialState(), { type: 'audio', layers: { rain: .5, brook: 1 } });
  s = reduce(s, { type: 'audio', volume: .8 });
  assert.deepEqual(soundLevels(s.sound, s.volume, s.layers), { rain: .4, brook: .8, night: 0, warmth: 0, ocean: 0, wind: 0, fire: 0, bells: 0 }); roundtrip(s);
  assert.throws(() => parseSaved(JSON.stringify({ ...s, layers: { rain: 2 } })));
  assert.throws(() => parseSaved(JSON.stringify({ ...s, layers: { unknown: .5 } })));
  assert.deepEqual(reduce(s, { type: 'audio', sound: 'off' }).layers, {});
});
test('reflections merge by edit revision without altering focus credit; immutable conflicts still reject', () => {
  const base = done('session');
  const first = reduce(base, { type: 'edit-tree', id: 'session', tag: 'Read', note: 'Chapter one', now: now + 2_000_000 });
  const second = reduce(first, { type: 'edit-tree', id: 'session', tag: 'Study', note: 'Chapter two', now: now + 3_000_000 });
  assert.equal(wallet(first), wallet(second)); roundtrip(second);
  assert.deepEqual(importBackup(first, exportBackup(second)).trees, second.trees);
  assert.deepEqual(importBackup(second, exportBackup(first)).trees, second.trees);
  const forged = JSON.parse(exportBackup(second)); forged.state.trees[0].species = 'pine';
  assert.throws(() => importBackup(first, JSON.stringify(forged)), /Conflicting/);
  const tie = JSON.parse(exportBackup(second)); tie.state.trees[0].note = 'Tie';
  assert.throws(() => importBackup(second, JSON.stringify(tie)), /Conflicting/);
});
test('network requests abort on timeout or caller cancellation and preserve successful responses', async () => {
  let aborted = 0;
  const hanging = (async (_: unknown, init?: RequestInit) => new Promise<Response>((_, reject) => {
    if (init?.signal?.aborted) { aborted++; reject(new Error('aborted')); return; }
    init?.signal?.addEventListener('abort', () => { aborted++; reject(new Error('aborted')); }, { once: true });
  })) as typeof fetch;
  await assert.rejects(() => boundedFetch(hanging, 20)('https://example.invalid'), /aborted/);
  const controller = new AbortController(); controller.abort();
  await assert.rejects(() => boundedFetch(hanging)('https://example.invalid', { signal: controller.signal }), /aborted/);
  assert.equal(aborted, 2);
  const result = await boundedFetch((async () => new Response('ok')) as typeof fetch)('https://example.invalid');
  assert.equal(await result.text(), 'ok');
});
test('extended countdown notification uses the target, leaving the shielding hard deadline intact', async () => {
  const state = start({ extendTimer: true }); let scheduled = 0;
  const notices = new NotificationCoordinator({ supported: true, granted: async () => true, list: async () => [], cancel: async () => undefined,
    schedule: async session => { scheduled = session.endsAt; } }, () => now);
  assert.equal(await notices.sync(state.active, true), 'scheduled');
  assert.equal(scheduled, now + 1500_000); assert.equal(state.active?.endsAt, now + 10_800_000);
});

test('custom tag colors round-trip while tag removal preserves history and prunes its color', () => {
  let s = reduce(done('colored'), { type: 'tag-color', tag: 'Study', color: '#386985' });
  assert.equal(s.tagColors.Study, '#386985'); roundtrip(s);
  assert.equal(reduce(s, { type: 'tag-color', tag: 'Study', color: 'javascript:bad' }), s);
  s = reduce(s, { type: 'tag-remove', name: 'Study' });
  assert.equal(s.tagColors.Study, undefined); assert.equal(s.trees[0].tag, 'Study'); roundtrip(s);
});
