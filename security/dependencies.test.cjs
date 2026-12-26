'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const braces = require('braces');
const { createRequire } = require('node:module');
const xcodeRequire = createRequire(require.resolve('xcode'));

test('actual Expo and Metro consumers resolve to the verified dependency copies', () => {
  const fs = require('node:fs');
  const expoRequire = createRequire(require.resolve('expo/package.json'));
  const cliRequire = createRequire(expoRequire.resolve('@expo/cli/package.json'));
  const signingRequire = createRequire(cliRequire.resolve('@expo/code-signing-certificates'));
  const micromatchRequire = createRequire(require.resolve('micromatch'));
  assert.throws(() => cliRequire.resolve('node-forge'), {code:'MODULE_NOT_FOUND'});
  assert.throws(() => signingRequire.resolve('node-forge'), {code:'MODULE_NOT_FOUND'});
  assert.equal(fs.realpathSync(micromatchRequire.resolve('braces')), fs.realpathSync(require.resolve('braces')));
  const pluginsRequire = createRequire(expoRequire.resolve('@expo/config-plugins/package.json'));
  assert.equal(fs.realpathSync(pluginsRequire.resolve('xcode')), fs.realpathSync(require.resolve('xcode')));
  assert.equal(xcodeRequire('./package.json').version, '4.0.0');
  assert.equal(cliRequire('zod/package.json').version, '4.6.7');
  assert.equal(fs.realpathSync(cliRequire.resolve('zod')),fs.realpathSync(require.resolve('zod')));
  assert.equal(Object.keys(require('../package-lock.json').packages).some(name => name.endsWith('/uuid')), false);
});

test('top-level brace helpers and arrays cannot bypass the nesting limit', () => {
  const pattern = '{'.repeat(4000) + 'a,b' + '}'.repeat(4000);
  for (const options of [{}, { expand: true }, { expand: true, nodupes: true }]) {
    assert.throws(() => braces(pattern, options), /Grove security: brace/);
    assert.throws(() => braces([pattern], options), /Grove security: brace/);
    assert.throws(() => braces.create(pattern, options), /Grove security: brace/);
  }
});

test('install verification rejects unknown source without partially applying patches', () => {
  const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
  const {spawnSync}=require('node:child_process');
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'grove-security-regression-'));
  try {
    fs.mkdirSync(path.join(temp,'scripts'));fs.mkdirSync(path.join(temp,'security'));
    const source=path.resolve(__dirname,'..');
    fs.copyFileSync(path.join(source,'scripts/dependency-security.cjs'),path.join(temp,'scripts/dependency-security.cjs'));
    fs.copyFileSync(path.join(__dirname,'patches.json'),path.join(temp,'security/patches.json'));
    const spec=JSON.parse(fs.readFileSync(path.join(__dirname,'patches.json'),'utf8'));
    const packages={};
    for (const patch of spec.patches) {
      const base=path.join(temp,'node_modules',patch.package);
      packages['node_modules/'+patch.package]={version:patch.version};
      fs.mkdirSync(path.dirname(path.join(base,patch.path)),{recursive:true});
      fs.writeFileSync(path.join(base,'package.json'),JSON.stringify({version:patch.version}));
      if (patch.beforeSha256!==null) fs.writeFileSync(path.join(base,patch.path),patch.contents);
    }
    fs.writeFileSync(path.join(temp,'package-lock.json'),JSON.stringify({packages}));
    fs.appendFileSync(path.join(temp,'node_modules/braces/lib/parse.js'),'\n// unreviewed change\n');
    const failed=spawnSync(process.execPath,[path.join(temp,'scripts/dependency-security.cjs'),'--apply'],{encoding:'utf8'});
    assert.notEqual(failed.status,0);assert.match(failed.stderr,/Unrecognized dependency contents/);
    assert.equal(fs.existsSync(path.join(temp,'node_modules/braces/lib/grove-depth-guard.js')),false);
  } finally {
    const resolved=path.resolve(temp);
    assert.equal(path.dirname(resolved),path.resolve(os.tmpdir()));
    assert.ok(path.basename(resolved).startsWith('grove-security-regression-'));
    fs.rmSync(resolved,{recursive:true,force:true});
  }
});

test('deep brace and parenthesis strings reject with a controlled guard error', () => {
  for (const [open,close] of [['{','}'],['(',')']]) {
    const pattern = open.repeat(4000)+'a,b'+close.repeat(4000);
    for (const api of ['parse','compile','expand','stringify']) {
      assert.throws(() => braces[api](pattern), /Grove security: brace/);
    }
  }
});

test('direct AST inputs cannot bypass depth guards or trigger infinite recursion', () => {
  let deep = {type:'text',value:'leaf'};
  for (let i=0;i<10000;i++) deep={type:'brace',nodes:[deep]};
  const cyclic={type:'root',nodes:[]};cyclic.nodes.push(cyclic);
  for (const api of ['compile','expand','stringify']) {
    for (const input of [deep,cyclic]) assert.throws(() => braces[api](input), /Grove security: brace/);
  }
});

test('normal nesting, literal escapes, ranges and Metro-style glob matching remain usable', () => {
  assert.deepEqual(braces.expand('src/{a,b}/{01..03}.ts'),[
    'src/a/01.ts','src/a/02.ts','src/a/03.ts','src/b/01.ts','src/b/02.ts','src/b/03.ts']);
  assert.equal(braces.stringify(braces.parse('a/{b,{c,d}}/e')), 'a/{b,{c,d}}/e');
  assert.deepEqual(braces.expand('file\\{literal\\}.js'), ['file{literal}.js']);
  assert.deepEqual(require('micromatch')(['src/a.ts','src/b.tsx','src/a.js','test/a.ts'],'src/*.{ts,tsx}'),['src/a.ts','src/b.tsx']);
  const nested='{'.repeat(16)+'a,b'+'}'.repeat(16);
  assert.equal(typeof braces.compile(nested),'string');
});

test('Xcode uses native crypto UUID generation and retries an existing project ID', () => {
  const project=require('xcode').project('Grove.xcodeproj/project.pbxproj');
  const values=['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'];
  const ids=values.map(value=>value.replaceAll('-','').slice(0,24).toUpperCase());
  project.hash={project:{objects:{PBXGroup:{[ids[0]]:{}}}}};
  const original=crypto.randomUUID; let calls=0;
  try {
    crypto.randomUUID=()=>{ assert.ok(calls<2, 'Collision retry must terminate'); return values[calls++]; };
    assert.equal(project.generateUuid(),ids[1]); assert.equal(calls,2);
  } finally { crypto.randomUUID=original; }
});

test('Xcode project UUID generation remains compatible with CommonJS consumers', () => {
  const project=require('xcode').project('Grove.xcodeproj/project.pbxproj');
  project.hash={project:{objects:{PBXGroup:{}}}};
  const ids=new Set(Array.from({length:1000},()=>project.generateUuid()));
  assert.equal(ids.size,1000);
  for (const id of ids) assert.match(id,/^[A-F0-9]{24}$/);
});

test('official Zod bounds reject oversized arrays, sets and maps before visiting elements', () => {
  const {z}=require('zod'); let visits=0;
  const item=z.string().transform(value=>{visits++;return value;});
  const cases=[
    [z.array(item).max(2),Array(100_000).fill('x')],
    [z.array(item).length(2),['a','b','c']],
    [z.set(item).max(2),new Set(['a','b','c'])],
    [z.set(item).size(2),new Set(['a','b','c'])],
    [z.map(item,item).max(2),new Map([['a','one'],['b','two'],['c','three']])],
    [z.map(item,item).size(2),new Map([['a','one'],['b','two'],['c','three']])],
  ];
  for(const [schema,input] of cases) {
    visits=0;const result=schema.safeParse(input);
    assert.equal(result.success,false);assert.equal(result.error.issues.length,1);assert.equal(visits,0);
  }
  visits=0;assert.deepEqual(z.array(item).max(2).parse(['a','b']),['a','b']);assert.equal(visits,2);
});

test('Expo actual plugin and MCP schemas remain compatible with the official Zod update', () => {
  const expoRequire=createRequire(require.resolve('expo/package.json'));
  const cliRequire=createRequire(expoRequire.resolve('@expo/cli/package.json'));
  const {PluginSchema,DevToolsPluginOutputSchema}=cliRequire('./build/src/start/server/DevToolsPlugin.schema.js');
  const {createMCPDevToolsExtensionSchema}=cliRequire('./build/src/start/server/createMCPDevToolsExtensionSchema.js');
  const plugin={packageName:'grove-in-memory-test',packageRoot:__dirname,cliExtensions:{description:'fixture',entryPoint:'index.js',commands:[{name:'inspect',title:'Inspect',environments:['mcp'],parameters:[{name:'count',type:'number'}]}]}};
  assert.equal(PluginSchema.safeParse(plugin).success,true);assert.equal(PluginSchema.safeParse({...plugin,packageName:''}).success,false);
  assert.equal(DevToolsPluginOutputSchema.safeParse([{type:'text',text:'ok',level:'info'},{type:'image',url:'https://example.invalid/a.png'}]).success,true);
  assert.equal(DevToolsPluginOutputSchema.safeParse([{type:'image',url:'invalid'}]).success,false);
  const schema=createMCPDevToolsExtensionSchema(plugin);
  assert.deepEqual(schema.parse({command:'inspect',count:2}),{command:'inspect',count:2});
  for(const value of [{command:'other'},{command:'inspect',count:'2'},{command:'inspect',extra:1}])assert.equal(schema.safeParse(value).success,false);
  const json=require('zod').toJSONSchema(schema);assert.equal(json.additionalProperties,false);assert.equal(json.properties.command.type,'string');
});
