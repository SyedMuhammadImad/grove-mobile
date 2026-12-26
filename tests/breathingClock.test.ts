import assert from 'node:assert/strict';
import test from 'node:test';
import { elapsedBreathing, pauseBreathing, startBreathing } from '../src/breathingClock';

test('repeated pause and background events consume time only once across resume', () => {
  const first = startBreathing({ at: null, elapsedMs: 0 }, 1000);
  const paused = pauseBreathing(first, 1250, 60000);
  assert.deepEqual(pauseBreathing(paused, 9000, 60000), paused);
  const resumed = startBreathing(paused, 10000);
  assert.equal(elapsedBreathing(resumed, 10250, 60000), 500);
  assert.equal(pauseBreathing(resumed, 10250, 60000).elapsedMs, 500);
});
