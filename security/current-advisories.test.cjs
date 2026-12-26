'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');

test('Expo fingerprint matching remains case-sensitive after a hostile matcher options object',()=>{
  const fromFingerprint=createRequire(require.resolve('@expo/fingerprint/package.json'));
  const {minimatch}=fromFingerprint('minimatch');
  const pattern='grove-security-cache-example.txt';
  const candidate=pattern.toUpperCase();
  const hostile=JSON.parse('{"__proto__":{"nocase":true}}');
  try { minimatch(candidate,pattern,hostile); } catch (error) { assert.ok(error instanceof Error); }
  assert.equal(minimatch(candidate,pattern),false);
  assert.equal(minimatch(candidate,pattern,{nocase:true}),true);
  assert.equal(minimatch('src/notes.txt','src/**/*.txt'),true);
});

test('the updated glob excludes an absolute ignored path when the real directory contains braces',()=>{
  const fromFingerprint=createRequire(require.resolve('@expo/fingerprint/package.json'));
  const {globSync}=fromFingerprint('glob');
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'grove-advisory-'));
  try{
    const cwd=path.join(temp,'root{one,two}');fs.mkdirSync(cwd);
    fs.writeFileSync(path.join(cwd,'allowed.txt'),'fixture');
    const ignored=path.join(cwd,'ignored.txt');fs.writeFileSync(ignored,'fixture');
    const matches=globSync('*',{cwd,root:cwd,ignore:['/ignored.txt']});
    assert.deepEqual(matches.map(name=>path.basename(name)),['allowed.txt']);
  }finally{
    assert.equal(path.dirname(temp),os.tmpdir());
    fs.rmSync(temp,{recursive:true,force:true});
  }
});

test('updated SVG CSS selector dependencies preserve ordinary XML matching and handle deep selectors without stack overflow',()=>{
  const fromSvg=createRequire(require.resolve('react-native-svg/package.json'));
  const css=fromSvg('css-select');
  const fromCss=createRequire(fromSvg.resolve('css-select'));
  const {Element}=fromCss('domhandler');
  const {parse,stringify}=fromCss('css-what');
  const leaf=new Element('path',{'data-role':'leaf'},[]);
  const hidden=new Element('path',{'data-role':'leaf',class:'hidden'},[]);
  const svg=new Element('svg',{},[leaf,hidden]);
  leaf.parent=svg;hidden.parent=svg;leaf.next=hidden;hidden.prev=leaf;
  const selector='svg > path[data-role="leaf"]:not(.hidden)';
  assert.deepEqual(css.default(selector,[svg],{xmlMode:true}),[leaf]);
  assert.deepEqual(parse(stringify(parse(selector))),parse(selector));
  const deep=':not('.repeat(4000)+'path'+')'.repeat(4000);
  let serialized;
  try { serialized=stringify(parse(deep)); }
  catch (error) { assert.doesNotMatch(String(error),/call stack|RangeError/i); return; }
  assert.ok(serialized.length>0);
});

test('Expo uses the updated Windows spawn implementation and preserves literal arguments',()=>{
  const fromExpo=createRequire(require.resolve('@expo/spawn-async/package.json'));
  const spawn=fromExpo('cross-spawn');
  const values=['plain','a b','quote"here','amp&caret^percent%','trailing\\'];
  const result=spawn.sync(process.execPath,['-e','process.stdout.write(JSON.stringify(process.argv.slice(1)))',...values],{encoding:'utf8',timeout:10000});
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout),values);
});
