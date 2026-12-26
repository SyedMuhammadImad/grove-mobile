'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
module.exports = ({ root, lock, cliRequire, signingRequire }) => {
  for (const [location, pkg] of Object.entries(lock.packages)) {
    assert.ok(!location.endsWith('/node-forge'), 'Forge must be absent from lockfile');
    for (const field of ['dependencies','optionalDependencies','peerDependencies']) {
      assert.ok(!pkg[field]?.['node-forge'], 'Forge dependency remains: '+location);
    }
  }
  for (const consumer of [cliRequire, signingRequire]) {
    assert.throws(() => consumer.resolve('node-forge'), {code:'MODULE_NOT_FOUND'}, 'Forge must not resolve');
  }
  assert.equal(cliRequire('./package.json').version, '57.0.32+grove.1');
  assert.equal(signingRequire('./package.json').version, '0.0.6+grove.1');
  assert.equal(signingRequire('@peculiar/x509/package.json').version, '2.2.0');
  const digest = b => crypto.createHash('sha256').update(b).digest('hex');
  const manifest = JSON.parse(fs.readFileSync(path.join(root,'vendor/native-crypto-files.json'),'utf8'));
  for (const [name, files] of Object.entries(manifest)) {
    const base = path.dirname(name === 'cli' ? cliRequire.resolve('./package.json') : signingRequire.resolve('./package.json'));
    for (const [rel,hash] of Object.entries(files)) {
      const target=path.resolve(base,rel);
      assert.ok(target.startsWith(base+path.sep));
      assert.equal(digest(fs.readFileSync(target)),hash,'Native crypto fork changed: '+rel);
    }
  }
  const provenance=JSON.parse(fs.readFileSync(path.join(root,'vendor/provenance.json'),'utf8'));
  for(const entry of Object.values(provenance)) {
    assert.equal(digest(fs.readFileSync(path.join(root,'vendor',entry.forkTarball))),entry.forkTarballSha256);
  }
};
