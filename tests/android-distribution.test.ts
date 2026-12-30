import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { initialState, parseSaved, reduce } from '../src/engine';
import { platformState } from '../src/platformState';

test('Android restores an old strict timer once without changing its deadline or historical records', () => {
  const state = initialState();
  state.strict = true;
  state.windows = [{ id: 'guard-1', name: 'Quiet', enabled: true, days: [1], start: 540, end: 600 }];
  const old = parseSaved(JSON.stringify(reduce(state, { type: 'start', now: 1_800_000_000_000, id: 'existing' })));
  assert.equal(old.active?.blocking, true);
  const next = platformState(old, 'android');
  assert.equal(next.strict, false);
  assert.deepEqual(next.active, { ...old.active, blocking: false });
  assert.equal(next.windows[0].enabled, false);
  assert.equal(old.windows[0].enabled, true);
  assert.equal(platformState(next, 'android'), next);
  assert.equal(platformState(old, 'ios'), old);
  assert.equal(platformState(old, 'web'), old);
  const ended = reduce(next, { type: 'tick', now: old.active!.endsAt });
  assert.equal(ended.trees.length, 1);
  assert.equal(ended.trees[0].blocking, false);
  assert.equal(reduce(ended, { type: 'tick', now: old.active!.endsAt + 1 }).trees.length, 1);
});

test('Android native production sources use a dedicated quiet rule without reading notifications', () => {
  const root = 'modules/grove-focus/android/src/main';
  const files = readdirSync(root, { recursive: true, encoding: 'utf8' });
  const source = files.filter(p => /\.(kt|xml|java)$/.test(p)).map(p => readFileSync(join(root, p), 'utf8')).join('\n');
  assert.doesNotMatch(source, /AccessibilityService|ACTION_ACCESSIBILITY_SETTINGS|BIND_ACCESSIBILITY_SERVICE|GroveWebsiteService|<queries>/i);
  assert.match(source, /android.permission.PACKAGE_USAGE_STATS/);
  assert.doesNotMatch(source, /BIND_NOTIFICATION_LISTENER_SERVICE|setInterruptionFilter|setNotificationPolicy|QUERY_ALL_PACKAGES/);
  assert.match(source, /android.permission.ACCESS_NOTIFICATION_POLICY/);
  assert.match(source, /android.permission.SCHEDULE_EXACT_ALARM/);
  assert.match(source, /setAutomaticZenRuleState/);
  assert.match(source, /android.appwidget.action.APPWIDGET_UPDATE/);
  assert.deepEqual([...source.matchAll(/AsyncFunction\("([^"]+)"/g)].map(m => m[1]).sort(), ['authorizeUsage', 'getUsageReport', 'quietTimer', 'updateWidget']);
});
