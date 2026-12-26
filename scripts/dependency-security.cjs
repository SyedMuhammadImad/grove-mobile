'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const apply = process.argv.includes('--apply');
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const spec = JSON.parse(fs.readFileSync(path.join(root, 'security/patches.json'), 'utf8'));
const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
const packages = new Set(spec.patches.map(p => p.package));
for (const name of packages) {
  const locations = Object.keys(lock.packages).filter(p => p.endsWith('/'+name));
  if (locations.length !== 1 || locations[0] !== 'node_modules/'+name) {
    throw new Error('Security patch layout changed; review every installed copy of '+name);
  }
}
const pending = [];
for (const patch of spec.patches) {
  const packageRoot = path.join(root, 'node_modules', patch.package);
  const installed = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
  if (installed.version !== patch.version) throw new Error('Re-review security patch for '+patch.package+' '+installed.version);
  const file = path.resolve(packageRoot, patch.path);
  if (!file.startsWith(packageRoot+path.sep)) throw new Error('Unsafe patch path');
  if (digest(Buffer.from(patch.contents)) !== patch.afterSha256) throw new Error('Patch specification hash mismatch');
  const current = fs.existsSync(file) ? digest(fs.readFileSync(file)) : null;
  if (current === patch.afterSha256) continue;
  if (current !== patch.beforeSha256) throw new Error('Unrecognized dependency contents: '+file);
  pending.push([file,patch.contents]);
}
if (pending.length && !apply) throw new Error('Dependency security patches missing. Run npm install with lifecycle scripts enabled.');
// Verify the packages the real consumers load, including nested copies. A
// passing root-level regression is insufficient if Metro/Expo resolve elsewhere.
const { createRequire } = require('node:module');
const expoRequire = createRequire(require.resolve('expo/package.json'));
const cliRequire = createRequire(expoRequire.resolve('@expo/cli/package.json'));
const signingRequire = createRequire(cliRequire.resolve('@expo/code-signing-certificates'));
const micromatchRequire = createRequire(require.resolve('micromatch'));
const validators=Object.keys(lock.packages).filter(name=>name.endsWith('/zod'));
if (validators.length!==1 || validators[0]!=='node_modules/zod' || cliRequire('zod/package.json').version !== '4.6.7' ||
    fs.realpathSync(cliRequire.resolve('zod')) !== fs.realpathSync(require.resolve('zod'))) {
  throw new Error('Re-review Expo schema validator version and actual consumer');
}
for (const [consumer, name] of [[micromatchRequire, 'braces']]) {
  if (fs.realpathSync(consumer.resolve(name)) !== fs.realpathSync(require.resolve(name))) {
    throw new Error('Security patch bypass: consumer resolves another copy of '+name);
  }
}
const xcodeRequire = createRequire(require.resolve('xcode'));
const pluginsRequire = createRequire(expoRequire.resolve('@expo/config-plugins/package.json'));
if (xcodeRequire('./package.json').version !== '4.0.0' ||
    Object.keys(lock.packages).some(name => name.endsWith('/uuid')) ||
    fs.realpathSync(pluginsRequire.resolve('xcode')) !== fs.realpathSync(require.resolve('xcode'))) {
  throw new Error('Re-review Xcode native-crypto UUID implementation and actual consumer');
}
require('./verify-native-crypto.cjs')({ root, lock, cliRequire, signingRequire });
require('./verify-config-merge.cjs')({root,lock});
for (const [file,contents] of pending) fs.writeFileSync(file, contents);
console.log('Dependency security patches: '+(pending.length ? 'applied '+pending.length : 'verified')+'; Forge-free Expo port verified.');
