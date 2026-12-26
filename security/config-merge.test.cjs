'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const merge=require('../vendor/config-merge/index.cjs'),legacy=require('./fixtures/deepmerge-4.3.1.cjs');
test('replacement defeats target, source, null-prototype and nested poison while reproducing legacy exploit',()=>{
 const hostile=JSON.parse('{"__proto__":{"grovePoison":true},"normal":{"ok":1}}');assert.equal(legacy(hostile,{}).grovePoison,true);
 for(const poison of ['__proto__','constructor','prototype']){
  const payload=JSON.parse('{"'+poison+'":{"grovePoison":true},"normal":{"ok":1}}');
  for(const result of [merge(payload,{}),merge(Object.create(null),payload),merge({}, {nested:payload}).nested]){
   assert.equal(Object.getPrototypeOf(result),Object.prototype);assert.equal(result.grovePoison,undefined);assert.deepEqual(result.normal,{ok:1});
  }
 }assert.equal({}.grovePoison,undefined);
});
test('replacement matches legacy on 500 deterministic nested configuration pairs without input mutation',()=>{
 let seed=42;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const value=depth=>{const k=Math.floor(random()*(depth?6:4));if(k===0)return Math.floor(random()*100);if(k===1)return String(Math.floor(random()*100));if(k===2)return null;if(k===3)return random()>.5;if(k===4)return [value(depth-1),value(depth-1)];return {one:value(depth-1),two:value(depth-1)};};
 for(let i=0;i<500;i++){const a={ios:{a:value(3)},plugins:[value(2)]},b={ios:{b:value(3)},plugins:[value(2)]};const snapshot=JSON.stringify([a,b]);assert.deepEqual(merge(a,b),legacy(a,b));assert.equal(JSON.stringify([a,b]),snapshot);}
});
test('merge callbacks, symbols, hidden/inherited fields, atomics and clone false remain compatible',()=>{
 const marker=Symbol('key'),date=new Date(0),regex=/ok/,react={$$typeof:Symbol.for('react.element')};
 const a={ios:{permissions:['a'],nested:{one:1}},[marker]:{a:1}},b={ios:{permissions:['b'],nested:{two:2}},[marker]:{b:2}};
 assert.deepEqual(merge(a,b),legacy(a,b));
 for(const options of [{arrayMerge:(_a,b)=>b},{customMerge:key=>key==='ios'?(_a,b)=>({custom:b}):undefined},{isMergeableObject:value=>!!value&&Object.getPrototypeOf(value)===Object.prototype},{clone:false}])assert.deepEqual(merge(a,b,options),legacy(a,b,{...options}));
 for(const item of [date,regex,react])assert.equal(merge({}, {item}).item,item);
 assert.equal(merge({}, {ios:a.ios},{clone:false}).ios,a.ios);
 assert.deepEqual(merge(Object.create({hidden:1}),{hidden:2,own:3}),legacy(Object.create({hidden:1}),{hidden:2,own:3}));
 assert.deepEqual(merge.all([{a:{one:1}},{a:{two:2}}]),{a:{one:1,two:2}});assert.throws(()=>merge.all({}));
 assert.deepEqual(merge({},'ab'),legacy({},'ab'));
});
test('cycles and excessive nesting fail with a controlled limit',()=>{
 const cyclic={};cyclic.self=cyclic;assert.throws(()=>merge({},cyclic),/100 nested levels/);
 let deep={};for(let i=0;i<110;i++)deep={deep};assert.throws(()=>merge({},deep),/100 nested levels/);
});
test('hostile option names remain data and cannot poison callback settings',()=>{
 const options=JSON.parse('{"__proto__":{"groveOptionPoison":true}}');
 options.arrayMerge=(_a,b,settings)=>{assert.equal(settings.groveOptionPoison,undefined);assert.equal(Object.getPrototypeOf(settings),Object.prototype);return b;};
 assert.deepEqual(merge([], [1],options),[1]);
});
test('every real Expo consumer uses the reviewed replacement and tampering is rejected',()=>{
 const root=path.resolve(__dirname,'..'),lock=require('../package-lock.json');require('../scripts/verify-config-merge.cjs')({root,lock});
 const config=createRequire(require.resolve('@expo/config/package.json'));assert.equal(config('deepmerge/package.json').name,'@grove/config-merge');
 assert.deepEqual(config('deepmerge')({ios:{one:1}},{ios:{two:2}}),{ios:{one:1,two:2}});
 assert.equal(fs.realpathSync(config.resolve('deepmerge')),fs.realpathSync(require.resolve('deepmerge')));
 const temp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'grove-merge-guard-'));
 try{
  fs.mkdirSync(path.join(temp,'vendor/config-merge'),{recursive:true});fs.mkdirSync(path.join(temp,'node_modules/deepmerge'),{recursive:true});
  for(const file of ['config-merge-provenance.json','grove-config-merge-1.0.1.tgz'])fs.copyFileSync(path.join(root,'vendor',file),path.join(temp,'vendor',file));
  for(const file of Object.keys(require('../vendor/config-merge-provenance.json').files)){
   fs.copyFileSync(path.join(root,'vendor/config-merge',file),path.join(temp,'vendor/config-merge',file));
   fs.copyFileSync(path.join(root,'vendor/config-merge',file),path.join(temp,'node_modules/deepmerge',file));
  }
  fs.appendFileSync(path.join(temp,'node_modules/deepmerge/index.cjs'),'\n// unreviewed change');
  assert.throws(()=>require('../scripts/verify-config-merge.cjs')({root:temp,lock:{packages:{'node_modules/deepmerge':{}}}}),/Unreviewed config merge file/);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
});
