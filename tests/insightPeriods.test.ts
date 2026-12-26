import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { calendarWindow, periodInsights, type CalendarPeriod } from '../src/insightPeriods';
import type { Tree } from '../src/engine';
const tree=(id:string,date:Date,minutes=25,tag='Study',outcome:'grown'|'withered'='grown'):Tree=>({id,startedAt:date.getTime()-minutes*60_000,endsAt:date.getTime(),finishedAt:date.getTime(),minutes,species:'oak',tag,outcome});
test('calendar periods start locally, weeks start Monday, and leap/month/year offsets avoid date overflow',()=>{
  const now=new Date(2026,2,31,12).getTime();
  const previous=calendarWindow('month',now,-1);assert.equal(new Date(previous.start).getMonth(),1);assert.equal(new Date(previous.start).getDate(),1);assert.equal(new Date(previous.end).getMonth(),2);
  const leap=periodInsights([],'month',new Date(2024,1,29,12).getTime());assert.equal(leap.buckets.length,29);
  const week=calendarWindow('week',new Date(2026,0,1,12).getTime());assert.equal(new Date(week.start).getDay(),1);assert.equal(new Date(week.start).getFullYear(),2025);
  const year=calendarWindow('year',now,-1);assert.equal(new Date(year.start).getFullYear(),2025);assert.equal(new Date(year.end).getFullYear(),2026);
  assert.throws(()=>calendarWindow('day',NaN));assert.throws(()=>calendarWindow('month',now,1));
});
test('period boundaries, literal All tag, failed sessions and future completions never inflate focus totals',()=>{
  const now=new Date(2026,9,24,15).getTime(),window=calendarWindow('day',now);
  const history=[tree('start',new Date(window.start),5,'All'),tree('now',new Date(now),10,'All'),tree('future',new Date(now+1000),100,'All'),tree('before',new Date(window.start-1),15,'All'),tree('failed',new Date(now),25,'All','withered'),tree('other-tag',new Date(now),20,'Work')];
  const data=periodInsights(history,'day',now,0,'All');assert.equal(data.selected.length,3);assert.equal(data.buckets.reduce((sum,b)=>sum+b.minutes,0),15);assert.equal(data.previousMinutes,15);
  assert.equal(periodInsights(history,'day',now).buckets.reduce((sum,b)=>sum+b.minutes,0),35);
});
test('day boundaries respect 23-hour and 25-hour local days rather than assuming 24 hours',()=>{
  const code="import {calendarWindow} from './src/insightPeriods.ts'; const result=[new Date(2026,2,8,12),new Date(2026,10,1,12)].map(d=>{const w=calendarWindow('day',d.getTime());return (w.end-w.start)/3600000});console.log(JSON.stringify(result));";
  const result=spawnSync(process.execPath,['--import','tsx','--input-type=module','-e',code],{encoding:'utf8',env:{...process.env,TZ:'America/New_York'}});
  assert.equal(result.status,0,result.stderr);assert.deepEqual(JSON.parse(result.stdout.trim()),[23,25]);
});
test('calendar buckets conserve exactly the selected completed minutes across ranges and tags',()=>{
  const now=new Date(2026,9,24,18).getTime();
  const history=Array.from({length:1000},(_,i)=>tree(`session-${i}`,new Date(now-i*37*60_000),5+i%40,i%2?'Work':'Study',i%5?'grown':'withered'));
  for(const period of ['day','week','month','year'] as CalendarPeriod[])for(let offset=-4;offset<=0;offset++)for(const tag of [null,'Work','Study']){
    const data=periodInsights(history,period,now,offset,tag);
    const expected=data.selected.filter(t=>t.outcome==='grown').reduce((sum,t)=>sum+t.minutes,0);
    assert.equal(data.buckets.reduce((sum,b)=>sum+b.minutes,0),expected,`${period}/${offset}/${tag}`);
    assert.ok(data.selected.every(t=>t.finishedAt>=data.start&&t.finishedAt<data.end&&t.finishedAt<=now));
  }
});

test('design filtering applies to current buckets and the previous full period without multiplying minutes', () => {
  const now = new Date(2026, 9, 25, 12).getTime();
  const history: Tree[] = [
    { ...tree('oak-now', new Date(now), 25), coinMultiplier: 3 },
    { ...tree('pine-now', new Date(now), 10), species: 'pine', coinMultiplier: 3 },
    { ...tree('pine-before', new Date(2026, 9, 24, 12), 15), species: 'pine' },
    { ...tree('pine-future', new Date(now + 1000), 30), species: 'pine' },
  ];
  const data = periodInsights(history, 'day', now, 0, 'Study', 'pine');
  assert.equal(data.buckets.reduce((sum, b) => sum + b.minutes, 0), 10);
  assert.equal(data.previousMinutes, 15);
  assert.deepEqual(data.selected.map(t => t.id), ['pine-now']);
});
