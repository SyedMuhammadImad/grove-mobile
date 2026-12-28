import test from 'node:test';
import assert from 'node:assert/strict';
import { reduce, initialState, parseSaved, importBackup, exportBackup, type Tree } from '../src/engine';
import { weeklyProgress, duration } from '../src/weeklyGoal';

const goal = {task:'Programming', minutes:540};
const day = (offset: number) => new Date(2026, 2, 2 + offset, 12).getTime();
const tree = (offset:number,minutes:number,tag=goal.task) => ({tag,minutes,finishedAt:day(offset),outcome:'grown'} as Tree);

test('nine hours over a Monday to Sunday week totals exactly 540 minutes',()=>{
  const trees:Tree[]=[];
  for(let i=0;i<7;i++){
    const p=weeklyProgress(goal,trees,day(i));
    assert.equal(p.left,i===0?78:77);
    trees.push(tree(i,p.left));
    assert.equal(weeklyProgress(goal,trees,day(i)).left,0);
  }
  assert.equal(weeklyProgress(goal,trees,day(6)).weekLeft,0);
  assert.equal(weeklyProgress(goal,trees,day(7)).weekDone,0);
  assert.equal(duration(78),'1h 18 min');
});

test('only finished matching sessions count, missed days spread forward, overrun is safe',()=>{
 const trees=[tree(-1,90),tree(0,60,'Study'),tree(0,25),tree(1,100),{...tree(0,30),outcome:'withered' as const}];
 const p=weeklyProgress(goal,trees,day(0));
 assert.equal(p.left,53);assert.equal(p.weekDone,25);
 assert.equal(weeklyProgress(goal,[],day(1)).left,90);
 assert.equal(weeklyProgress(goal,[tree(0,100)],day(1)).left,74);
 assert.equal(weeklyProgress(goal,[tree(0,550)],day(6)).left,0);
 assert.equal(weeklyProgress(goal,[tree(5,500)],day(6)).left,40);
});

test('goal persistence, restore, timer assignment, removal and active session safety',()=>{
 const base=initialState();
 const state=reduce(base,{type:'weekly-goal',goal});
 assert.equal(state.tag,goal.task);
 assert.deepEqual(parseSaved(JSON.stringify(state)).weeklyGoal,goal);
 assert.deepEqual(importBackup(base,exportBackup(state)).weeklyGoal,goal);
 assert.equal(reduce(state,{type:'tag-remove',name:goal.task}),state);
 const active=reduce(state,{type:'start',now:day(0),id:'first'});
 assert.equal(active.active?.tag,goal.task);
 assert.equal(reduce(active,{type:'weekly-goal',goal:null}),active);
 const done=reduce(active,{type:'tick',now:day(0)+25*60000});
 assert.equal(weeklyProgress(goal,done.trees,day(0)+25*60000).left,53);
 const removed=reduce(done,{type:'weekly-goal',goal:null});
 assert.equal(removed.weeklyGoal,undefined);assert.deepEqual(removed.trees,done.trees);
 assert.equal(reduce(removed,{type:'weekly-goal',goal:{task:'programming',minutes:60}}).tags.length,removed.tags.length);
});

test('bad input cannot corrupt an old save or its tag list',()=>{
 const state=initialState();
 for (const minutes of [0,-1,NaN,Infinity,1.2,10081]) assert.equal(reduce(state,{type:'weekly-goal',goal:{...goal,minutes}}),state);
 assert.equal(reduce(state,{type:'weekly-goal',goal:{task:'   ',minutes:20}}),state);
 assert.throws(()=>parseSaved(JSON.stringify({...state,weeklyGoal:goal})));
 assert.equal(parseSaved(JSON.stringify(state)).weeklyGoal,undefined);
});

test('daily shares always total the exact weekly target for every whole-minute goal',()=>{
  for(let target=1;target<=10080;target++){
    const sessions:Tree[]=[];
    const plan={task:goal.task, minutes:target};
    for(let i=0;i<7;i++){
      let left=weeklyProgress(plan,sessions,day(i)).left;
      assert.ok(left>=0 && left<=1440);
      while(left>0) {
        const batch=Math.min(left,180);
        sessions.push(tree(i,batch));
        left-=batch;
      }
    }
    assert.equal(weeklyProgress(plan,sessions,day(6)).weekDone,target);
  }
});
