import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, SPECIES } from '../src/catalog';
import { initialState, reduce, parseSaved, unlocked, wallet, type GroveState, type Tree } from '../src/engine';
import { designPaths } from '../src/treeGeometry';
import { nurseryItems, quickPicks } from '../src/nurseryModel';

function funded():GroveState {
  const base=Date.UTC(2025,0,1), duration=180*60_000;
  const trees:Tree[]=Array.from({length:200},(_,index)=>({id:`earned-${index}`,startedAt:base+index*duration,endsAt:base+(index+1)*duration,finishedAt:base+(index+1)*duration,minutes:180,species:'oak',tag:'Study',outcome:'grown'}));
  return {...initialState(),trees};
}
test('100 original collectible IDs are unique and every previous unlock price stays unchanged',()=>{
  assert.equal(SPECIES.length,100);assert.equal(new Set(SPECIES).size,100);
  assert.equal(new Set(SPECIES.map(id=>CATALOG[id].name)).size,100);
  const legacy={oak:0,pine:0,blossom:0,maple:50,willow:80,cedar:120,jacaranda:160,baobab:240,moonflower:320,wisteria:0,palmetto:0,lantern:0,snowbirch:0};
  for(const [id,cost]of Object.entries(legacy)) assert.equal(CATALOG[id as keyof typeof legacy].cost,cost);
  for(const id of SPECIES) {assert.match(id,/^[a-z]+$/);assert.ok(Number.isInteger(CATALOG[id].cost)&&CATALOG[id].cost>=0);}
});
test('each new vector design has deterministic distinct geometry, with bounded finite paths and faded alternatives',()=>{
  const signatures=new Set<string>(),shapes=new Set<string>();let count=0;
  for(const id of SPECIES) {
    const entry=CATALOG[id];if(!entry.design)continue;
    count++;shapes.add(entry.design.shape);
    const paths=designPaths(entry.design,entry.leaf,entry.light);
    assert.ok(paths.length>3&&paths.length<100,id);
    assert.deepEqual(designPaths(entry.design,entry.leaf,entry.light),paths);
    for(const path of paths){assert.match(path.d,/^M/);assert.doesNotMatch(path.d,/NaN|Infinity|undefined|url\(|script/);assert.match(path.fill??'none',/^(none|#[A-Fa-f0-9]{6})$/);}
    signatures.add(JSON.stringify(paths));
    assert.notDeepEqual(designPaths(entry.design,'#A89A78','#C1B697',true),paths);
  }
  assert.equal(count,87);assert.equal(signatures.size,87);assert.equal(shapes.size,15);
});
test('expanded collection purchases deduct the exact cost once and survive durable validation',()=>{
  let state=funded(),spent=0;
  for(const id of SPECIES) if(!CATALOG[id].season && !unlocked(state,id)) {
    const before=wallet(state); state=reduce(state,{type:'buy',species:id});spent+=CATALOG[id].cost;
    assert.equal(wallet(state),before-CATALOG[id].cost,id);
    const repeated=reduce(state,{type:'buy',species:id});assert.deepEqual(repeated,state);
    assert.equal(unlocked(state,id),true);
  }
  assert.equal(wallet(state),36_000-spent);
  state=reduce(state,{type:'choose',species:'rainbow'});
  assert.equal(parseSaved(JSON.stringify(state)).species,'rainbow');
  assert.deepEqual(parseSaved(JSON.stringify(state)),state);
});
test('nursery search, ownership, price ordering and quick picks preserve selection without inventing unlocks',()=>{
  const empty=initialState();assert.equal(nurseryItems(empty,'','affordable',null,'price').length,0);
  assert.deepEqual(nurseryItems(empty,'BLUE SPRUCE','all',null,'collection'),['spruce']);
  assert.equal(nurseryItems(empty,'','all','Palm','name').length,8);
  assert.equal(nurseryItems(empty,'','owned',null,'name').length,3);
  let state=funded();state=reduce(state,{type:'buy',species:'rainbow'});state=reduce(state,{type:'choose',species:'rainbow'});
  const before=JSON.stringify(state),picks=quickPicks(state);
  assert.equal(picks[0],'rainbow');assert.ok(picks.length<=8);assert.equal(new Set(picks).size,picks.length);assert.ok(picks.every(id=>unlocked(state,id)));
  const ids=nurseryItems(state,'','affordable',null,'price');for(let i=1;i<ids.length;i++)assert.ok(CATALOG[ids[i]].cost>=CATALOG[ids[i-1]].cost);
  assert.equal(JSON.stringify(state),before);
});
