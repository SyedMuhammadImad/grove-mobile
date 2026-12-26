import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, parseSaved, reduce, Session } from '../src/engine';
import { startTransaction } from '../src/startTransaction';
import { NotificationCoordinator, NOTICE_PREFIX, NoticeAdapter, ScheduledNotice } from '../src/notificationCoordinator';

test('native start is committed only after durable staging and successful preparation', async () => {
  const events: string[] = []; let disk = '';
  const next = await startTransaction(initialState(), 1000, 'native', {
    write: async state => { disk = JSON.stringify(state); events.push(state.active ? 'commit' : 'pendingStart' in state ? 'stage' : 'rollback'); },
    prepare: async () => { assert.equal(parseSaved(disk).active, null); events.push('prepare'); }, cleanup: async () => {},
  });
  assert.deepEqual(events, ['stage', 'prepare', 'commit']); assert.equal(next.active!.id, 'native');
});
test('failed native preparation cleans up and never grants a phantom session', async () => {
  let disk = ''; let cleaned = false;
  await assert.rejects(startTransaction(initialState(), 1000, 'failure', {
    write: async state => { disk = JSON.stringify(state); },
    prepare: async () => { throw Error('denied'); }, cleanup: async () => { cleaned = true; },
  }), /denied/);
  assert.equal(cleaned, true); assert.equal(parseSaved(disk).active, null);
});
test('failed commit and rollback still leave a non-creditable staged record', async () => {
  let disk = '', writes = 0, cleaned = false;
  await assert.rejects(startTransaction(initialState(), 1000, 'disk-full', {
    write: async state => { if (++writes > 1) throw Error('disk full'); disk = JSON.stringify(state); },
    prepare: async () => {}, cleanup: async () => { cleaned = true; },
  }));
  assert.equal(cleaned, true); assert.equal(parseSaved(disk).active, null); assert.equal(parseSaved(disk).trees.length, 0);
});
test('missing original preference fields migrate without dropping history', () => {
  const old: Record<string, unknown> = { ...initialState() }; delete old.alerts; delete old.strict;
  const migrated = parseSaved(JSON.stringify(old)); assert.equal(migrated.alerts, false); assert.equal(migrated.strict, false);
});
function fake() {
  let notices: ScheduledNotice[] = [{ identifier: 'other-app-feature' }]; let permitted = true;
  const adapter: NoticeAdapter = {
    supported: true, granted: async () => permitted, list: async () => [...notices],
    cancel: async id => { notices = notices.filter(n => n.identifier !== id); },
    schedule: async session => { notices.push({ identifier: NOTICE_PREFIX + session.id, sessionId: session.id, endsAt: session.endsAt }); },
  };
  const session = (id: string): Session => reduce(initialState(), { type: 'start', now: 1000, id }).active!;
  return { adapter, session, list: () => notices, deny: () => { permitted = false; } };
}
test('reconciliation schedules once and preserves unrelated notifications', async () => {
  const f = fake(), c = new NotificationCoordinator(f.adapter, () => 1000), session = f.session('one');
  assert.equal(await c.sync(session, true), 'scheduled'); await c.sync(session, true);
  assert.equal(f.list().length, 2);
  await c.sync(null, true); assert.deepEqual(f.list(), [{ identifier: 'other-app-feature' }]);
});
test('rapid session replacement and cancellation leave no stale completion alert', async () => {
  const f = fake(), c = new NotificationCoordinator(f.adapter, () => 1000);
  await Promise.all([c.sync(f.session('one'), true), c.sync(f.session('two'), true), c.sync(null, true)]);
  assert.deepEqual(f.list(), [{ identifier: 'other-app-feature' }]);
});
test('permission denial cancels stale Grove alerts and reports the actual state', async () => {
  const f = fake(), c = new NotificationCoordinator(f.adapter, () => 1000);
  await c.sync(f.session('one'), true); f.deny();
  assert.equal(await c.sync(f.session('two'), true), 'permission-needed');
  assert.deepEqual(f.list(), [{ identifier: 'other-app-feature' }]);
});
test('expired sessions and disabled alerts are never newly scheduled', async () => {
  const f = fake(), c = new NotificationCoordinator(f.adapter, () => 2_000_000);
  assert.equal(await c.sync(f.session('expired'), true), 'off');
  assert.equal(await c.sync(f.session('off'), false), 'off');
  assert.equal(f.list().length, 1);
});
test('native scheduling failure is surfaced instead of claimed as scheduled', async () => {
  const f = fake(); f.adapter.schedule = async () => { throw Error('native scheduler failed'); };
  assert.equal(await new NotificationCoordinator(f.adapter, () => 1000).sync(f.session('fail'), true), 'error');
});
