import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, reduce, parseSaved, wallet, unlocked, exportBackup, type GroveState, type Tree } from '../src/engine';
import { monthlyEvent, eventClaim } from '../src/events';
import manifest from '../content/events.json';
import { CATALOG, SOUNDS, validLayers, SPECIES } from '../src/catalog';
import { breathPhase, BREATHING, WELLNESS_MIXES } from '../src/wellness';
import { LANGUAGES, TRANSLATIONS, translateText, validLanguage } from '../src/languages';
const now=new Date(2026,9,29,12).getTime();
const grown=(id:string,minutes:number,finishedAt:number):Tree=>({id,minutes,startedAt:finishedAt-minutes*60000,endsAt:finishedAt,finishedAt,species:'oak',tag:'Study',outcome:'grown',coinMultiplier:3});
test('all monthly themes use real Grove trees, roll over years and gate upcoming rewards',()=>{
  assert.equal(manifest.themes.length,12);assert.equal(new Set(manifest.themes.map(t=>t.title)).size,12);
  for(let month=0;month<12;month++){const e=monthlyEvent(initialState(),new Date(2026,month,15).getTime());assert.ok(CATALOG[e.species]);assert.equal(e.tiers.length,3);assert.equal(e.active,true);}
  assert.equal(monthlyEvent(initialState(),new Date(2026,11,15).getTime(),1).id,'2027-01');
  assert.equal(monthlyEvent({...initialState(),trees:[grown('future',180,now+100000000)]},now,1).tiers.some(t=>t.done),false);
});
test('event claims require current completed work, are idempotent, and survive backup roundtrip',()=>{
  let s=initialState();const e=monthlyEvent(s,now),claim=e.tiers[0].id;
  assert.equal(reduce(s,{type:'claim',id:claim,now}),s);
  s={...s,trees:[grown('one',180,now-60000),grown('two',180,now-12000000),grown('three',180,now-24000000),grown('four',60,now-36000000),grown('excluded-future',180,now+1)]};
  const original=wallet(s);for(const t of monthlyEvent(s,now).tiers)s=reduce(s,{type:'claim',id:t.id,now});
  assert.equal(wallet(s),original+100);assert.equal(unlocked(s,e.species),true);
  assert.equal(reduce(s,{type:'claim',id:claim,now}),s);assert.deepEqual(parseSaved(JSON.stringify(s)),s);
  const next=monthlyEvent(s,now,1);assert.equal(reduce(s,{type:'claim',id:next.tiers[0].id,now}),s);
  assert.equal(eventClaim('event:2026-13:1'),null);assert.equal(eventClaim('event:2026-10:4'),null);
});
test('monthly eligibility excludes previous month, failed history and future completion',()=>{
  const start=monthlyEvent(initialState(),now).start;
  const s={...initialState(),trees:[grown('old',180,start-1),{...grown('failed',180,now-1000),outcome:'withered' as const},grown('later',180,now+1),grown('valid',90,now)]};
  assert.equal(monthlyEvent(s,now).minutes,90);
});
test('breathing guides skip zero holds, cycle exactly, and all free mixes validate',()=>{
  assert.equal(breathPhase(BREATHING[0].steps,3).name,'Breathe in');assert.equal(breathPhase(BREATHING[0].steps,4).name,'Breathe out');assert.equal(breathPhase(BREATHING[0].steps,10).name,'Breathe in');
  assert.equal(breathPhase(BREATHING[2].steps,4).name,'Rest gently');assert.equal(breathPhase(BREATHING[2].steps,8).name,'Breathe out');
  assert.equal(SOUNDS.length,9);for(const mix of WELLNESS_MIXES)assert.equal(validLayers(mix.layers),true);assert.equal(validLayers({ocean:NaN}),false);assert.equal(validLayers({tracking:1}),false);
});
test('language packs have matching keys, placeholders, Unicode and safe English fallback',()=>{
  assert.deepEqual(Object.keys(TRANSLATIONS.es).sort(),Object.keys(TRANSLATIONS.ur).sort());assert.equal(LANGUAGES.length,3);
  for(const [key,value] of Object.entries(TRANSLATIONS.es)){assert.ok(value.trim());assert.equal(key.includes('{0}'),value.includes('{0}'));}
  assert.equal(translateText('25 min','ur'),'25 منٹ');assert.equal(translateText('My private note','es'),'My private note');assert.equal(translateText('Focus','es'),'Concentración');assert.equal(validLanguage('unknown'),false);
});
