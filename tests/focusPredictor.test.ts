import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import type { Tree } from '../src/engine';
import { focusReview, trainFocusPredictor } from '../src/focusPredictor';

const session = (date: Date, outcome: Tree['outcome'], note = '', tag = 'Study'): Tree => ({
  id: `${date.getTime()}-${outcome}`, startedAt: date.getTime(), endsAt: date.getTime()+25*60_000,
  finishedAt: date.getTime()+25*60_000, minutes: 25, species: 'oak', tag, outcome, note,
});

test('sparse and future data cannot produce a personalized plan', () => {
  const now = new Date(2026,11,23,12).getTime();
  assert.equal(trainFocusPredictor([],now).recommendation,null);
  assert.equal(trainFocusPredictor([session(new Date(now+86400_000),'grown')],now).count,0);
  assert.equal(trainFocusPredictor(Array.from({length:4},(_,i)=>session(new Date(now-(i+1)*86400_000),'grown')),now).recommendation,null);
});

test('local history fits a finite personal prediction without reading note text', () => {
  const now = new Date(2026,11,23,12).getTime();
  const rows = Array.from({length:8},(_,i)=>session(new Date(2026,11,21-i*7,9),'grown','private reflection'));
  rows.push(session(new Date(2026,11,22,17),'withered','another private note'));
  const fitted = trainFocusPredictor(rows,now);
  assert.ok(fitted.recommendation);
  assert.equal(fitted.recommendation?.hour,9);
  assert.equal(fitted.recommendation?.tag,'Study');
  assert.ok(fitted.recommendation!.probability > fitted.baseline);
  assert.ok(fitted.recommendation!.probability <= 1);
  assert.equal(JSON.stringify(fitted).includes('private'),false);
});

test('week and month reviews use local calendar and exclude future sessions', () => {
  const now = new Date(2026,11,23,12).getTime();
  const rows = [session(new Date(2026,11,22,8),'grown','Read chapter'),session(new Date(2026,11,15,8),'grown'),session(new Date(2026,11,24,8),'grown')];
  const week = focusReview(rows,now,'week');
  assert.equal(week.start,new Date(2026,11,21).getTime());
  assert.equal(week.minutes,25);
  assert.equal(week.priorMinutes,25);
  assert.deepEqual(week.notes,['Read chapter']);
  const month = focusReview(rows,now,'month');
  assert.equal(month.start,new Date(2026,11,1).getTime());
  assert.equal(month.minutes,50);
  assert.equal(month.sessions,2);
});

test('observed night slot has a future occurrence and distinct tags stay bounded', () => {
  const now = new Date(2026,11,23,12).getTime();
  const rows = Array.from({length:10_000},(_,i)=>session(new Date(2026,11,22,2),'grown','',`Tag ${i}`));
  const start = performance.now();
  const model = trainFocusPredictor(rows,now);
  assert.equal(model.count,10_000);
  assert.equal(model.recommendation?.hour,2);
  assert.ok(model.recommendation!.nextAt > now);
  assert.ok(model.recommendation!.nextAt <= now + 8*86400_000);
  assert.ok(performance.now()-start < 3000, 'large distinct-tag history should remain responsive');
});

test('retired intentions and all-failed histories do not yield a plan', () => {
  const now = new Date(2026,11,23,12).getTime();
  const failed = Array.from({length:8},(_,i)=>session(new Date(2026,11,22-i,9),'withered','', 'Study'));
  assert.equal(trainFocusPredictor(failed,now,['Study']).recommendation,null);
  const old = Array.from({length:8},(_,i)=>session(new Date(2026,11,22-i,9),'grown','', 'Retired'));
  assert.equal(trainFocusPredictor(old,now,['Study']).count,0);
  assert.equal(trainFocusPredictor(old,now,['Study']).recommendation,null);
  assert.equal(trainFocusPredictor([...old,...failed],now,['Study']).recommendation,null);
});

test('unusual intention names do not collide with slot keys', () => {
  const now = new Date(2026,11,23,12).getTime();
  const rows = Array.from({length:6},(_,i)=>session(new Date(2026,11,22-i,9),'grown','', 'Study\u0000 2'));
  assert.equal(trainFocusPredictor(rows,now,['Study\u0000 2']).recommendation?.tag,'Study\u0000 2');
});

test('nonexistent spring-forward local hour rolls to the next valid week', () => {
  const code = `import {trainFocusPredictor} from './src/focusPredictor.ts'; const start=new Date(2026,2,1,2); const now=new Date(2026,2,7,12).getTime(); const rows=Array.from({length:6},(_,i)=>({id:String(i),startedAt:start.getTime()-i*7*86400000,finishedAt:start.getTime()-i*7*86400000+1500000,endsAt:start.getTime()-i*7*86400000+1500000,minutes:25,species:'oak',tag:'Study',outcome:'grown'})); const choice=trainFocusPredictor(rows,now).recommendation; console.log(choice?.nextAt,choice?.hour);`;
  const result = spawnSync(process.execPath,['--import','tsx','--input-type=module','-e',code],{encoding:'utf8',env:{...process.env,TZ:'America/New_York',FORCE_COLOR:'0'}});
  assert.equal(result.status,0,result.stderr);
  const [at,hour] = result.stdout.trim().split(' ').map(Number);
  assert.equal(hour,2);
  assert.equal(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',hour12:false}).format(new Date(at)),'02');
  assert.ok(at >= Date.parse('2026-03-15T06:00:00Z'));
});
