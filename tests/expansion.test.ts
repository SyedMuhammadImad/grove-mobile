import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, reduce, parseSaved, elapsed, remaining, deadline, MAX_PAUSE, exportBackup, importBackup, wallet, challenges, validWindows, GroveState } from '../src/engine';
const now = new Date(2026, 9, 19, 12).getTime();
const start = (patch: Partial<GroveState> = {}) => reduce({ ...initialState(), ...patch }, { type: 'start', now, id: 'one' });
const roundtrip = (state: GroveState) => assert.deepEqual(parseSaved(JSON.stringify(state)), state);
test('stopwatch rewards actual whole minutes and never an incomplete minute', () => {
  const a = start({ mode: 'stopwatch' });
  assert.equal(reduce(a, { type: 'finish', now: now + 59_999 }).trees[0].outcome, 'withered');
  const b = reduce(a, { type: 'finish', now: now + 125_000 });
  assert.equal(b.trees[0].minutes, 2); assert.equal(wallet(b), 6); roundtrip(b);
  const cap = reduce(a, { type: 'tick', now: now + 12_000_000 });
  assert.equal(cap.trees[0].minutes, 180); roundtrip(cap);
});
test('pause freezes elapsed and deadline, auto-resumes after five minutes without focus credit', () => {
  const a = start(), pause = reduce(a, { type: 'pause', now: now + 60_000 });
  assert.equal(elapsed(pause.active!, now + 100_000), 60_000);
  assert.equal(remaining(pause.active!, now + 100_000), 1440);
  assert.equal(deadline(pause.active!), a.active!.endsAt + MAX_PAUSE);
  const resume = reduce(pause, { type: 'tick', now: now + 60_000 + MAX_PAUSE + 10_000 });
  assert.equal(resume.active!.pausedAt, undefined); assert.equal(elapsed(resume.active!, now + 370_000), 70_000);
  assert.equal(resume.active!.endsAt, a.active!.endsAt + MAX_PAUSE); roundtrip(resume);
  const finish = reduce(resume, { type: 'tick', now: resume.active!.endsAt });
  assert.equal(wallet(finish), 75); roundtrip(finish);
  assert.equal(reduce(start({ strict: true }), { type: 'pause', now: now + 10_000 }).active!.pausedAt, undefined);
});
test('four pomodoros use a long break and offline time does not create extra trees', () => {
  let state = initialState(); state.mode = 'pomodoro';
  for (let i = 0; i < 4; i++) {
    state = reduce(state, { type: 'start', id: String(i), now: now + i * 3_000_000 });
    const end = state.active!.endsAt; state = reduce(state, { type: 'tick', now: end + 86_400_000 });
    assert.equal(state.breakEndsAt, end + (i === 3 ? 15 : 5) * 60_000);
  }
  assert.equal(state.trees.length, 4); roundtrip(state);
});
test('challenge rewards and tree purchases are idempotent and gated by earned coins', () => {
  let state = start(); assert.equal(reduce(state, { type: 'buy', species: 'maple' }), state);
  state = reduce(state, { type: 'tick', now: state.active!.endsAt });
  const c = challenges(state, state.trees[0].finishedAt)[0]; assert.equal(c.done, true);
  state = reduce(state, { type: 'claim', id: c.id, now: state.trees[0].finishedAt }); assert.equal(wallet(state), 85);
  assert.equal(reduce(state, { type: 'claim', id: c.id, now: now + 2_000_000 }).claimed.length, 1);
  assert.equal(reduce(state, { type: 'choose', species: 'moonflower' }).species, 'oak');
  state = reduce(state, { type: 'start', id: 'two', now: now + 3_000_000 }); state = reduce(state, { type: 'tick', now: state.active!.endsAt });
  state = reduce(state, { type: 'buy', species: 'maple' }); assert.equal(wallet(state), 110);
  assert.equal(reduce(state, { type: 'buy', species: 'maple' }), state); roundtrip(state);
});
test('backups merge once, retain local settings and reject conflicting IDs or active imports', () => {
  const source = reduce(start(), { type: 'tick', now: now + 1_500_000 });
  const local = { ...initialState(), sound: 'rain' as const };
  const backup = exportBackup(source), merged = importBackup(local, backup);
  assert.equal(merged.sound, 'rain'); assert.equal(merged.trees.length, 1); assert.deepEqual(importBackup(merged, backup), merged);
  const reordered = JSON.parse(backup); reordered.state.trees[0] = Object.fromEntries(Object.entries(reordered.state.trees[0]).reverse());
  assert.equal(importBackup(merged, JSON.stringify(reordered)).trees.length, 1);
  const conflict = JSON.parse(backup); conflict.state.trees[0].tag = 'Read'; assert.throws(() => importBackup(merged, JSON.stringify(conflict)), /Conflicting/);
  assert.throws(() => importBackup(start(), backup), /Finish/);
  assert.equal(JSON.parse(exportBackup(start())).state.active, null);
});
test('legacy state migrates with defaults without losing history or protected state', () => {
  const old = { version: 1, minutes: 25, species: 'oak', tag: 'Study', goal: 60, alerts: false, strict: false, active: null, trees: [] };
  const restored = parseSaved(JSON.stringify(old)); assert.equal(restored.mode, 'countdown'); assert.deepEqual(restored.tags, initialState().tags);
  const custom = reduce(initialState(), { type: 'tag', name: 'Thesis' }); assert.equal(custom.tags.at(-1), 'Thesis');
  assert.equal(reduce(custom, { type: 'tag', name: 'thesis' }), custom); roundtrip(custom);
});
test('weekly guard windows support overnight intervals and reject duplicates or unsafe durations', () => {
  const w = { id: 'night', name: 'Sleep', days: [1, 2], start: 1380, end: 420, enabled: true };
  assert.equal(validWindows([w]), true); assert.equal(validWindows([w, w]), false);
  assert.equal(validWindows([{ ...w, end: 1380 }]), false);
  assert.equal(validWindows([{ ...w, start: 400, end: 410 }]), false);
  assert.equal(validWindows([{ ...w, days: [1, 1] }]), false);
  roundtrip(reduce(initialState(), { type: 'windows', windows: [w] }));
});
test('shared sessions require server outcome, use clock offset and settle once', () => {
  const a = reduce(initialState(), { type: 'start', now, id: 'group', roomId: 'room', roomOffsetMs: 60_000 });
  assert.equal(remaining(a.active!, now - 60_000), 1500); assert.equal(deadline(a.active!), now + 1_440_000);
  assert.equal(reduce(a, { type: 'tick', now: now + 8_000_000 }), a);
  assert.equal(reduce(a, { type: 'room-result', id: 'room', outcome: 'grown', now: now + 1000 }), a);
  const b = reduce(a, { type: 'room-result', id: 'room', outcome: 'grown', now: a.active!.endsAt });
  assert.equal(wallet(b), 75); assert.equal(reduce(b, { type: 'room-result', id: 'room', outcome: 'grown', now: now + 2_000_000 }), b); roundtrip(b);
  const c = reduce(a, { type: 'abandon', now: now + 8_000_000 }); assert.equal(wallet(c), 0); roundtrip(c);
});
test('repeated legitimate pauses never make saved progress unreadable', () => {
  let state = start();
  for (let i = 0; i < 300; i++) {
    const at = state.active!.startedAt + (state.active!.pausedMs ?? 0) + 1000;
    state = reduce(state, { type: 'pause', now: at });
    state = reduce(state, { type: 'resume', now: at + MAX_PAUSE });
    roundtrip(state);
  }
  assert.equal(state.active!.pausedMs, 90_000_000);
  assert.equal(wallet(state), 0);
});
