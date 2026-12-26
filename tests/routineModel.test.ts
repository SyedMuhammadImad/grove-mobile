import assert from 'node:assert/strict';
import test from 'node:test';
import { adaptivePlan, canApplyAdaptivePlan, defaultRoutines, editRoutine, persistRoutineEdit, persistRoutineEditWhenReady, validRoutines } from '../src/routineModel';
import type { Tree } from '../src/engine';
import { initialState, reduce } from '../src/engine';

test('routines validate before storage and applying', () => {
  assert.equal(validRoutines(defaultRoutines), true);
  const edited = editRoutine(defaultRoutines, 'student', 90, 'countdown');
  assert.equal(edited[0].minutes, 90);
  assert.equal(edited[0].mode, 'countdown');
  assert.equal(defaultRoutines[0].minutes, 25);
  assert.throws(() => editRoutine(defaultRoutines, 'student', 181, 'countdown'));
  assert.equal(validRoutines([{ ...defaultRoutines[0], name: 'Bad\nname' }, ...defaultRoutines.slice(1)]), false);
  assert.equal(validRoutines([defaultRoutines[1], defaultRoutines[0], defaultRoutines[2]]), false);
});

test('deferred local save does not commit before storage resolves and rejects without replacing prior routines', async () => {
  let resolveWrite!: () => void;
  const deferred = new Promise<void>(resolve => { resolveWrite = resolve; });
  let committed: typeof defaultRoutines | undefined;
  const pending = persistRoutineEdit(defaultRoutines, 'student', 55, 'countdown', async () => deferred).then(next => { committed = next; });
  assert.equal(Boolean(committed), false);
  // A Focus view may unmount and reenter while this app-level operation remains pending.
  resolveWrite(); await pending;
  assert.equal(committed?.[0].minutes, 55);
  assert.equal(defaultRoutines[0].minutes, 25);
  await assert.rejects(persistRoutineEdit(defaultRoutines, 'student', 55, 'countdown', async () => { throw new Error('storage unavailable'); }));
  assert.equal(defaultRoutines[0].minutes, 25);
});

test('unreadable routine storage blocks writes until a successful read', async () => {
  let writes = 0;
  const write = async () => { writes++; };
  await assert.rejects(persistRoutineEditWhenReady(false, defaultRoutines, 'student', 40, 'countdown', write), /must load/);
  assert.equal(writes, 0);
  assert.equal(defaultRoutines[0].minutes, 25);
  const loaded = await persistRoutineEditWhenReady(true, defaultRoutines, 'student', 40, 'countdown', write);
  assert.equal(writes, 1);
  assert.equal(loaded[0].minutes, 40);
});

test('applying a routine controls the next real timer and cannot change an active session', () => {
  const creator = editRoutine(defaultRoutines, 'creator', 70, 'pomodoro')[2];
  const selected = reduce(initialState(), { type: 'choose', minutes: creator.minutes, mode: creator.mode });
  assert.equal(selected.minutes, 70);
  assert.equal(selected.mode, 'pomodoro');
  const started = reduce(selected, { type: 'start', now: 1_000, id: 'routine-test' });
  assert.equal(started.active?.minutes, 70);
  assert.equal(started.active?.mode, 'pomodoro');
  assert.equal(started.active?.endsAt, 1_000 + 70 * 60_000);
  assert.equal(reduce(started, { type: 'choose', minutes: 5, mode: 'countdown' }), started);
});

test('adaptive plan needs established personal outcomes and applies only on confirmation', () => {
  const now = new Date(2026, 11, 23, 12).getTime();
  const history: Tree[] = Array.from({ length: 12 }, (_, i) => {
    const startedAt = new Date(2026, 11, 21 - i * 7, 9).getTime();
    return { id: String(i), startedAt, endsAt: startedAt + 30 * 60_000, finishedAt: startedAt + 30 * 60_000,
      minutes: 30, species: 'oak', tag: 'Study', outcome: 'grown' as const };
  });
  assert.equal(adaptivePlan(history.slice(0, 4), ['Study'], now), null);
  assert.equal(adaptivePlan(history.map(t => ({ ...t, outcome: 'withered' })), ['Study'], now), null);
  assert.equal(adaptivePlan(history.map((t, i) => ({ ...t, outcome: i < 3 ? 'grown' : 'withered' })), ['Study'], now), null);
  assert.equal(adaptivePlan(history, ['Work'], now), null);
  const plan = adaptivePlan(history, ['Study'], now);
  assert.ok(plan);
  assert.equal(plan.minutes, 30);
  assert.equal(canApplyAdaptivePlan(plan, ['Study'], true, false), false);
  assert.equal(canApplyAdaptivePlan(plan, ['Study'], false, true), false);
  assert.equal(canApplyAdaptivePlan(plan, ['Work'], false, false), false);
  const initial = initialState();
  assert.equal(initial.minutes, 25);
  assert.equal(defaultRoutines[0].minutes, 25);
  if (!canApplyAdaptivePlan(plan, initial.tags, false, false)) throw new Error('Expected applicable plan');
  const chosen = reduce(initial, { type: 'choose', minutes: plan.minutes, mode: plan.mode, tag: plan.tag });
  const started = reduce(chosen, { type: 'start', now, id: 'adapted' });
  assert.equal(started.active?.minutes, 30);
  assert.equal(started.active?.tag, 'Study');
  assert.equal(reduce(started, { type: 'choose', minutes: 60 }), started);
});
