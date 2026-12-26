import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LAND_STYLES, validLandStyle, type LandStyle} from '../src/landStyles';
import {initialState, reduce, parseSaved, exportBackup, importBackup, wallet, challenges, type GroveState} from '../src/engine';
import {syncProgress} from '../src/syncProgress';

test('old forests migrate to meadow; invalid land data cannot enter saved state or reducer',()=>{
  const old:Record<string,unknown>={...initialState()};delete old.landStyle;
  assert.equal(parseSaved(JSON.stringify(old)).landStyle,'meadow');
  for(const bad of [null,'',{},'constructor','__proto__','not-a-land']){
    assert.equal(validLandStyle(bad),false);
    assert.throws(()=>parseSaved(JSON.stringify({...initialState(),landStyle:bad})),/preferences/);
    assert.equal(reduce(initialState(),{type:'choose',landStyle:bad as LandStyle}).landStyle,'meadow');
  }
});

test('every landscape is free, durable and locked during focus without changing session/rewards',()=>{
  let state=initialState();const original=wallet(state);
  assert.equal(Object.keys(LAND_STYLES).length,6);
  assert.equal(new Set(Object.values(LAND_STYLES).map(p=>p.name)).size,6);
  for(const id of Object.keys(LAND_STYLES) as LandStyle[]){
    state=reduce(state,{type:'choose',landStyle:id});assert.equal(state.landStyle,id);
    assert.deepEqual(parseSaved(JSON.stringify(state)),state);assert.equal(wallet(state),original);
    assert.equal(state.trees.length,0);assert.equal(state.purchases.length,0);
    for(const color of [LAND_STYLES[id].sky,LAND_STYLES[id].top,LAND_STYLES[id].edge,LAND_STYLES[id].shadow,LAND_STYLES[id].ink,LAND_STYLES[id].accent])assert.match(color,/^#[\dA-F]{6}$/);
  }
  const active=reduce(state,{type:'start',id:'protected-style',now:1_000_000});
  assert.equal(reduce(active,{type:'choose',landStyle:'winter'}),active);
});

test('backup file retains local land style while cloud uploads only the default style',async()=>{
  const current={...initialState(),landStyle:'night' as const},remote={...initialState(),landStyle:'coast' as const};
  assert.equal(importBackup(current,exportBackup(remote)).landStyle,'night');
  let saved:unknown;
  const next=await syncProgress(current,{read:async()=>({revision:1,progress:JSON.parse(exportBackup(remote))}),save:async(_revision,payload)=>{saved=payload;return 2;}});
  assert.equal(next.landStyle,'night');assert.equal((saved as {state:GroveState}).state.landStyle,'meadow');
});

test('future history never completes daily/monthly challenges before completion time; claims remain idempotent',()=>{
  const now=new Date(2026,9,25,12).getTime(),finish=now+3_600_000;
  const grown=Array.from({length:20},(_,i)=>({id:`future-${i}`,startedAt:finish-25*60_000,endsAt:finish,finishedAt:finish,minutes:25,species:'oak' as const,tag:'Study',outcome:'grown' as const}));
  let state:GroveState={...initialState(),trees:grown};
  assert.equal(parseSaved(JSON.stringify(state)).trees.length,20,'Clock changes must not erase history');
  for(const c of challenges(state,now)){assert.equal(c.value,0);assert.equal(c.done,false);assert.equal(reduce(state,{type:'claim',id:c.id,now}),state);}
  const eligible=challenges(state,finish);assert.ok(eligible.every(c=>c.done));
  for(const c of eligible){state=reduce(state,{type:'claim',id:c.id,now:finish});const once=state;assert.equal(reduce(state,{type:'claim',id:c.id,now:finish}),once);}
  assert.equal(state.claimed.length,4);
});
