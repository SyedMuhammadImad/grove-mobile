import assert from 'node:assert/strict';
import test from 'node:test';
import { Session, MAX_PAUSE } from '../src/engine';
import { quietLabel, quietPlan } from '../src/quietPlan';

const now = 1_800_000_000_000;
const end = now + 25 * 60000;
const session: Session = { id:'a', startedAt:now, endsAt:end, minutes:25, species:'oak', tag:'Work' };
const off = {session:'', end:0};
test('quiet window ends at the requested time, even with extra focus time enabled', () => {
  assert.deepEqual(quietPlan(session, now), {session:'a',end});
  assert.deepEqual(quietPlan(null, now+1), off);
  assert.deepEqual(quietPlan(session, end), off);
  assert.deepEqual(quietPlan({...session,endsAt:now+180*60000,targetMinutes:25}, end), off);
  assert.deepEqual(quietPlan({...session,roomOffsetMs:5000}, now), {session:'a',end:end-5000});
  for (const endsAt of [Infinity,NaN,now+186*60000,now-1]) assert.deepEqual(quietPlan({...session,endsAt},now),off);
});
test('a pause in overtime cannot bring quiet mode back', () => {
  const overtime = {...session, minutes:180, endsAt:now+180*60000, targetMinutes:25, pausedAt:end+1000};
  assert.deepEqual(quietPlan(overtime,end+2000),off);
  assert.equal(quietPlan({...overtime, pausedAt:end-1000},end+2000).end,end+MAX_PAUSE);
});
test('pause, early resume and automatic resume across all timer lengths', () => {
  for(let minutes=5;minutes<=180;minutes++) {
    const endsAt = now+minutes*60000;
    const timer = {...session, minutes, endsAt};
    assert.equal(quietPlan({...timer,pausedAt:now},now).end,endsAt+MAX_PAUSE);
    for(let delay=0;delay<=MAX_PAUSE;delay+=1000) {
      const resumed={...timer, endsAt:endsAt+delay,pausedMs:delay};
      assert.equal(quietPlan(resumed,now+delay).end,endsAt+delay);
      assert.equal(quietPlan(resumed,endsAt+delay).session,'');
    }
  }
});
test('missing permissions and unscheduled focus never show success', () => {
  const ok={supported:true,access:true,exact:true,enabled:true,ready:true,configured:true,scheduled:true,perMode:true};
  assert.equal(quietLabel(ok,false,true),'Scheduled');
  for(const key of ['access','exact','ready','scheduled']) assert.equal(quietLabel({...ok,[key]:false},false,true),'Check settings');
  assert.equal(quietLabel(ok,true,true),'Check settings');
  assert.equal(quietLabel({...ok,enabled:false},false,false),'Off');
});
