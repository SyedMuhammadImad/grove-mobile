'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), crypto=require('node:crypto');
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const {createRequire}=require('node:module');
const expoRequire=createRequire(require.resolve('expo/package.json'));
const cliRequire=createRequire(expoRequire.resolve('@expo/cli/package.json'));
const signing=cliRequire('@expo/code-signing-certificates');
const signingRequire=createRequire(cliRequire.resolve('@expo/code-signing-certificates'));
const x=signingRequire('@peculiar/x509');
const asn=signingRequire('asn1js');
const message=Buffer.from('Grove native crypto: öäå 🌳\0 binary');
const pair=signing.generateKeyPair();
const opts={keyPair:pair,validityNotBefore:new Date(Date.now()-60000),validityNotAfter:new Date(Date.now()+3600000),commonName:'Grove, test + öäå 🌳'};
const certificate=signing.generateSelfSignedCodeSigningCertificate(opts);
const der=val=>Buffer.from(val.toBER(false));
function decode(bytes){const r=asn.fromBER(bytes);assert.equal(r.offset,bytes.length);return r.result;}
function malformedSignature(key,hash,bytes,withNull,count){
  const oids={sha256:'2.16.840.1.101.3.4.2.1',sha384:'2.16.840.1.101.3.4.2.2',sha512:'2.16.840.1.101.3.4.2.3'};
  const children=[new asn.ObjectIdentifier({value:oids[hash]})];
  if(withNull)children.push(new asn.Null());
  for(let i=0;i<count;i++)children.push(new asn.OctetString({valueHex:Buffer.from('extra '+i)}));
  const digest=der(new asn.Sequence({value:[new asn.Sequence({value:children}),new asn.OctetString({valueHex:crypto.createHash(hash).update(bytes).digest()})]}));
  const size=key.asymmetricKeyDetails.modulusLength/8;
  const encoded=Buffer.concat([Buffer.from([0,1]),Buffer.alloc(size-digest.length-3,255),Buffer.from([0]),digest]);
  return crypto.privateEncrypt({key,padding:crypto.constants.RSA_NO_PADDING},encoded);
}
test('new certificate and PEM key formats interoperate with native crypto',async()=>{
  const cert=await certificate,pem=signing.convertCertificateToCertificatePEM(cert);
  const parsed=signing.convertCertificatePEMToCertificate(pem),encoded=signing.convertKeyPairToPEM(pair);
  const recovered=signing.convertKeyPairPEMToKeyPair(encoded);
  signing.validateSelfSignedCertificate(parsed,recovered);
  assert.equal(parsed.subject.getField('CN').value,opts.commonName);
  assert.equal(parsed.subject.getField('OU'),null);
  assert.equal(parsed.native.verify(pair.publicKey),true);
  for(const input of [message,Buffer.alloc(0),Buffer.from(Array.from({length:256},(_,i)=>i))]){
    const sig=Buffer.from(signing.signBufferRSASHA256AndVerify(pair.privateKey,parsed,input),'base64');
    assert.equal(crypto.verify('sha256',input,pair.publicKey,sig),true);
    assert.equal(crypto.verify('sha256',Buffer.concat([input,Buffer.from('tampered')]),pair.publicKey,sig),false);
  }
});
test('low-exponent malformed DigestInfo rejects for all 18 adversarial variants',()=>{
  const keys=crypto.generateKeyPairSync('rsa',{modulusLength:2048,publicExponent:3});
  assert.equal(keys.publicKey.asymmetricKeyDetails.publicExponent,3n);
  for(const hash of ['sha256','sha384','sha512']){
    assert.equal(crypto.verify(hash,message,keys.publicKey,crypto.sign(hash,message,keys.privateKey)),true);
    for(const withNull of [false,true])for(const count of [1,2,4]){
      assert.equal(crypto.verify(hash,message,keys.publicKey,malformedSignature(keys.privateKey,hash,message,withNull,count)),false);
    }
  }
});
test('real Expo certificate validator rejects nested DigestAlgorithm signature attack',async()=>{
  const cert=await certificate;
  for(const withNull of [false,true]){
    const tree=decode(cert.native.raw),tbs=der(tree.valueBlock.value[0]);
    tree.valueBlock.value[2]=new asn.BitString({valueHex:malformedSignature(pair.privateKey,'sha256',tbs,withNull,2)});
    const parsed=signing.convertCertificatePEMToCertificate(der(tree));
    assert.equal(parsed.native.verify(pair.publicKey),false);
    assert.throws(()=>signing.validateSelfSignedCertificate(parsed,pair),/signature not valid/);
  }
});
test('certificate validation rejects expiry, future validity and unrelated keys',async()=>{
  const wrong=signing.generateKeyPair(),cert=await certificate;
  assert.throws(()=>signing.validateSelfSignedCertificate(cert,wrong),/public key/);
  assert.throws(()=>signing.validateSelfSignedCertificate(cert,{publicKey:pair.publicKey,privateKey:wrong.privateKey}),/key mismatch/);
  assert.throws(()=>signing.signBufferRSASHA256AndVerify(wrong.privateKey,cert,message),/not valid for certificate/);
  for(const [start,end] of [[-120000,-60000],[60000,120000]]){
    const expired=await signing.generateSelfSignedCodeSigningCertificate({...opts,validityNotBefore:new Date(Date.now()+start),validityNotAfter:new Date(Date.now()+end)});
    assert.throws(()=>signing.validateSelfSignedCertificate(expired,pair),/validity expired/);
  }
  await assert.rejects(signing.generateSelfSignedCodeSigningCertificate({...opts,validityNotAfter:opts.validityNotBefore}),/must be later/);
});
test('missing or inappropriate code-signing extensions fail closed',async()=>{
  const keys=await crypto.webcrypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
  const privateKey=crypto.KeyObject.from(keys.privateKey),publicKey=crypto.KeyObject.from(keys.publicKey);
  for(const extensions of [[],[new x.KeyUsagesExtension(x.KeyUsageFlags.digitalSignature,true)],
    [new x.KeyUsagesExtension(x.KeyUsageFlags.keyEncipherment,true),new x.ExtendedKeyUsageExtension(['1.3.6.1.5.5.7.3.3'],true)],
    [new x.KeyUsagesExtension(x.KeyUsageFlags.digitalSignature,true),new x.ExtendedKeyUsageExtension(['1.3.6.1.5.5.7.3.1'],true)]]){
    const made=await x.X509CertificateGenerator.createSelfSigned({name:'CN=Wrong use',keys,notBefore:opts.validityNotBefore,notAfter:opts.validityNotAfter,extensions},crypto.webcrypto);
    assert.throws(()=>signing.validateSelfSignedCertificate(signing.convertCertificatePEMToCertificate(made.toString('pem')),{privateKey,publicKey}),/Usage/);
  }
});
test('CSR generation, roundtrip, certificate issuance and project extension work',async()=>{
  const subject=signing.generateKeyPair(),issuer=await certificate;
  const request=await signing.generateCSR(subject,'Grove CSR, Unicode 🌳');
  const roundtrip=signing.convertCSRPEMToCSR(signing.convertCSRToCSRPEM(request));
  assert.equal(await roundtrip.verify(crypto.webcrypto),true);
  assert.equal(roundtrip.subjectName.getField('CN')[0],'Grove CSR, Unicode 🌳');
  const issued=await signing.generateDevelopmentCertificateFromCSR(pair.privateKey,issuer,roundtrip,'app-id','@test/scope');
  assert.equal(issued.native.verify(pair.publicKey),true);
  const ext=issued.parsed.getExtension(signing.expoProjectInformationOID);
  assert.equal(Buffer.from(ext.value).toString(),'app-id,@test/scope');
  assert.equal(issued.publicKey.equals(subject.publicKey),true);
  const sig=signing.signBufferRSASHA256AndVerify(subject.privateKey,issued,message);
  assert.equal(crypto.verify('sha256',message,subject.publicKey,Buffer.from(sig,'base64')),true);
  const tampered=decode(Buffer.from(roundtrip.rawData));
  tampered.valueBlock.value[2]=new asn.BitString({valueHex:Buffer.alloc(256)});
  await assert.rejects(signing.generateDevelopmentCertificateFromCSR(pair.privateKey,issuer,signing.convertCSRPEMToCSR(der(tampered)),'id','scope'),/CSR not self-signed/);
});
test('actual Expo manifest signing and project certificate loading use the replacement',async()=>{
  const cli=cliRequire('./build/src/utils/codesigning.js'),cert=await certificate;
  const pem=signing.convertKeyPairToPEM(pair),certPEM=signing.convertCertificateToCertificatePEM(cert);
  const signature=cli.signManifestString(message.toString(),{privateKey:pem.privateKeyPEM,certificateForPrivateKey:certPEM});
  assert.equal(crypto.verify('sha256',message,pair.publicKey,Buffer.from(signature,'base64')),true);
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'grove-signing-regression-'));
  try{
    const certPath=path.join(temp,'test.crt'),keyPath=path.join(temp,'test.key');
    fs.writeFileSync(certPath,certPEM);fs.writeFileSync(keyPath,pem.privateKeyPEM,{mode:0o600});
    const info=await cli.getCodeSigningInfoAsync({updates:{codeSigningCertificate:certPath,codeSigningMetadata:{keyid:'test',alg:'rsa-v1_5-sha256'}}},'keyid="test", alg="rsa-v1_5-sha256"',keyPath);
    assert.equal(info.keyId,'test');assert.equal(info.certificateForPrivateKey,certPEM);
  }finally{
    assert.equal(path.dirname(path.resolve(temp)),path.resolve(os.tmpdir()));assert.ok(path.basename(temp).startsWith('grove-signing-regression-'));
    fs.rmSync(temp,{recursive:true,force:true});
  }
});
test('certificate parsing bounds and RSA algorithm restrictions are enforced',()=>{
  assert.throws(()=>signing.convertCertificatePEMToCertificate('x'.repeat(1024*1024+1)),/1 MiB/);
  assert.throws(()=>signing.convertCSRPEMToCSR('x'.repeat(1024*1024+1)),/1 MiB/);
  assert.throws(()=>signing.convertCertificatePEMToCertificate('not a certificate'));
  const ec=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});
  assert.throws(()=>signing.convertPublicKeyPEMToPublicKey(ec.publicKey.export({format:'pem',type:'spki'})),/RSA/);
});
test('old Forge certificate and manifest signatures remain readable without Forge',()=>{
  const fixture=require('./fixtures/legacy-expo-certificate.json');
  const cert=signing.convertCertificatePEMToCertificate(fixture.certificatePEM);
  assert.equal(cert.native.verify(cert.publicKey),true);
  assert.equal(crypto.verify('sha256',Buffer.from(fixture.message),cert.publicKey,Buffer.from(fixture.signature,'base64')),true);
  assert.equal(cert.subject.getField('CN').value,'Existing Expo certificate');
  assert.equal(cert.subject.getField('O').value,'Grove Test Org');
  assert.equal(cert.subject.getField('OU').value,'TESTTEAM42');
});
function injectModules(replacements,load){
  const saved=[];
  try{
    for(const [name,exports] of replacements){
      const id=cliRequire.resolve(name);saved.push([id,require.cache[id]]);
      require.cache[id]={id,filename:id,loaded:true,exports};
    }
    return load();
  }finally{for(const [id,entry] of saved){if(entry)require.cache[id]=entry;else delete require.cache[id];}}
}
test('actual iOS signing identity parser consumes the new certificate adapter',async()=>{
  const fixture=require('./fixtures/legacy-expo-certificate.json');
  let calls=0;
  const entry=cliRequire.resolve('./build/src/run/ios/codeSigning/Security.js');
  delete require.cache[entry];
  // Keep the replacement alive until the lazy spawn import has run.
  const spawnId=cliRequire.resolve('@expo/spawn-async');const original=require.cache[spawnId];
  try{
    require.cache[spawnId]={id:spawnId,filename:spawnId,loaded:true,exports:async(cmd,args)=>{
      calls++;assert.equal(cmd,'security');assert.deepEqual(args,['find-certificate','-c','TESTTEAM42','-p']);
      return {stdout:fixture.certificatePEM};
    }};
    const parser=cliRequire('./build/src/run/ios/codeSigning/Security.js');
    const result=await parser.resolveCertificateSigningInfoAsync('TESTTEAM42');
    assert.deepEqual(result,{signingCertificateId:'TESTTEAM42',codeSigningInfo:'Existing Expo certificate',appleTeamName:'Grove Test Org',appleTeamId:'TESTTEAM42'});
    assert.equal(calls,1);
  }finally{delete require.cache[entry];if(original)require.cache[spawnId]=original;else delete require.cache[spawnId];}
});
test('actual online-development CLI path awaits CSR creation before requesting certificate',async()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'grove-csr-regression-'));
  const entry=cliRequire.resolve('./build/src/utils/codesigning.js');
  const previous=require.cache[entry];delete require.cache[entry];
  let requests=0;const cert=await certificate;
  const pem=signing.convertCertificateToCertificatePEM(cert);
  try{
    const cli=injectModules([
      ['./build/src/api/user/UserSettings.js',{getExpoHomeDirectory:()=>temp}],
      ['./build/src/api/user/actions.js',{tryGetUserAsync:async()=>({__typename:'User',primaryAccount:{id:'owner'},accounts:[]})}],
      ['./build/src/api/graphql/queries/AppQuery.js',{AppQuery:{byIdAsync:async()=>({ownerAccount:{id:'owner'},scopeKey:'@test/grove'})}}],
      ['./build/src/api/getProjectDevelopmentCertificate.js',{getProjectDevelopmentCertificateAsync:async(id,csrPEM)=>{
        requests++;assert.equal(id,'disposable-project');assert.equal(typeof csrPEM,'string');
        assert.equal(await signing.convertCSRPEMToCSR(csrPEM).verify(crypto.webcrypto),true);
        return pem;
      }}],
      ['./build/src/api/getExpoGoIntermediateCertificate.js',{getExpoGoIntermediateCertificateAsync:async()=>pem}],
      ['./build/src/utils/env.js',{env:{EXPO_OFFLINE:false}}],
    ],()=>cliRequire('./build/src/utils/codesigning.js'));
    const info=await cli.getCodeSigningInfoAsync({extra:{eas:{projectId:'disposable-project'}}},'keyid="expo-root"');
    assert.equal(requests,1);assert.equal(info.keyId,'expo-go');assert.equal(info.scopeKey,'@test/grove');
    assert.equal(info.certificateChainForResponse.length,2);
  }finally{
    delete require.cache[entry];if(previous)require.cache[entry]=previous;
    assert.equal(path.dirname(path.resolve(temp)),path.resolve(os.tmpdir()));assert.ok(path.basename(temp).startsWith('grove-csr-regression-'));
    fs.rmSync(temp,{recursive:true,force:true});
  }
});
