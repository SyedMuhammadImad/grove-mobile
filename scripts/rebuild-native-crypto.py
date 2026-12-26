from pathlib import Path
import tarfile, json, hashlib, base64, shutil, difflib
import argparse,urllib.request
parser=argparse.ArgumentParser();parser.add_argument('--work-dir',required=True);args=parser.parse_args()
app=Path(__file__).resolve().parent.parent;vendor=app/'vendor';work=Path(args.work_dir).resolve();work.mkdir(parents=True,exist_ok=True)
provenance_saved=json.loads((vendor/'provenance.json').read_text(encoding='utf-8'))
for name,file,url in [('cli','expo-cli-57.0.32.tgz','https://registry.npmjs.org/@expo/cli/-/cli-57.0.32.tgz'),('signing','expo-code-signing-certificates-0.0.6.tgz','https://registry.npmjs.org/@expo/code-signing-certificates/-/code-signing-certificates-0.0.6.tgz')]:
 target=work/file
 if not target.exists():
  with urllib.request.urlopen(url,timeout=60) as response:target.write_bytes(response.read())
 (work/f'upstream-{name}-pack.json').write_text(json.dumps([{'integrity':provenance_saved[name]['registryIntegrity']}]),encoding='utf-8')
def write(p,s): p.parent.mkdir(parents=True,exist_ok=True);p.write_text(s,encoding='utf-8',newline='\n')
def pack(src,dst):
 import gzip,io
 with dst.open('wb') as f, gzip.GzipFile(filename='',mode='wb',fileobj=f,mtime=0) as gz,tarfile.open(fileobj=gz,mode='w') as tar:
  for p in sorted(src.rglob('*')):
   if p.is_file():
    b=p.read_bytes();info=tarfile.TarInfo('package/'+p.relative_to(src).as_posix());info.size=len(b);info.mode=0o755 if p.name=='cli' else 0o644;tar.addfile(info,io.BytesIO(b))
provenance={}
for name,file,ver in [('cli','expo-cli-57.0.32.tgz','57.0.32'),('signing','expo-code-signing-certificates-0.0.6.tgz','0.0.6')]:
 src=work/file;meta=json.loads((work/f'upstream-{name}-pack.json').read_text(encoding='utf-8-sig'));meta=next(iter(meta.values())) if isinstance(meta,dict) else meta[0]
 assert 'sha512-'+base64.b64encode(hashlib.sha512(src.read_bytes()).digest()).decode()==meta['integrity']
 provenance[name]={'upstreamVersion':ver,'registryIntegrity':meta['integrity'],'upstreamTarballSha256':hashlib.sha256(src.read_bytes()).hexdigest()}
 dest=work/name
 dest.mkdir(exist_ok=True)
 with tarfile.open(src) as tar:tar.extractall(dest,filter='data')
cli=work/'cli/package'; original=(cli/'package.json').read_text(encoding='utf-8');pkg=json.loads(original)
pkg['version']='57.0.32+grove.1';pkg['description']+=' - Grove native-crypto port (local fork, not an official Expo release)'
pkg['peerDependencies']['expo-router']='~57.0.29'
del pkg['dependencies']['node-forge']
pkg['dependencies']['@expo/code-signing-certificates']='0.0.6+grove.1'
pkg.pop('devDependencies',None)
write(cli/'package.json',json.dumps(pkg,indent=2)+'\n')
diffs=[]
for rel in ['build/src/utils/codesigning.js','build/src/run/ios/codeSigning/Security.js']:
 p=cli/rel;before=p.read_text(encoding='utf-8');after=before
 if rel.endswith('/codesigning.js'):
  old='const csr = (0, _codesigningcertificates().generateCSR)('
  assert after.count(old)==1;after=after.replace(old,'const csr = await (0, _codesigningcertificates().generateCSR)(')
 else:
  after=after.replace('_nodeforge','_grovecertificates')
  after=after.replace('require("node-forge")','require("@expo/code-signing-certificates")')
  after=after.replace('.default.pki.certificateFromPem(pem)', '.default.convertCertificatePEMToCertificate(pem)')
 after='\n'.join(line for line in after.splitlines() if not line.startswith('//# sourceMappingURL='))+'\n'
 assert after!=before
 write(p,after);p.with_suffix('.js.map').unlink()
 diffs.extend(difflib.unified_diff(before.splitlines(True),after.splitlines(True),fromfile='upstream/'+rel,tofile='grove/'+rel))
write(vendor/'expo-cli-native-crypto.patch',''.join(diffs))
notice='''Grove local port of Expo code signing. Not an official Expo release.
Upstream @expo/cli 57.0.32 and @expo/code-signing-certificates 0.0.6 are MIT licensed; licenses retained.
node-forge is removed, not renamed or bundled. RSA primitives and signature verification use Node crypto/OpenSSL and native WebCrypto.
@peculiar/x509 2.2.0 supplies ASN.1 certificate/CSR handling. Certificate/CSR generation is now asynchronous.
The CLI CSR call is awaited and iOS identity parsing uses the new certificate API. Other CLI code is unchanged.
The public package names are preserved only for Expo dependency resolution. Fork versions carry explicit +grove.1 metadata.
The optional router peer is constrained to SDK 57 to avoid npm selecting an incompatible SDK 58 peer.
This is a project-maintained compatibility port, not a universal drop-in replacement for Forge.
'''
write(cli/'GROVE-NATIVE-CRYPTO.md',notice)
sign=vendor/'code-signing-certificates'
shutil.copy2(work/'signing/package/LICENSE',sign/'LICENSE')
write(sign/'NOTICE.md',notice)
write(sign/'package.json',json.dumps({'name':'@expo/code-signing-certificates','version':'0.0.6+grove.1','description':'Grove native crypto and Peculiar X.509 port of the Expo certificate API','main':'main.js','types':'main.d.ts','license':'MIT','engines':{'node':'>=22.10.0'},'dependencies':{'@peculiar/x509':'2.2.0','reflect-metadata':'0.2.2'}},indent=2)+'\n')
pack(sign,vendor/'expo-code-signing-certificates-0.0.6-grove.1.tgz')
pack(cli,vendor/'expo-cli-57.0.32-grove.1.tgz')
write(vendor/'native-crypto-files.json',json.dumps({name:{p.relative_to(base).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(base.rglob('*')) if p.is_file()} for name,base in [('cli',cli),('signing',sign)]},indent=2)+'\n')
for name,file in [('cli','expo-cli-57.0.32-grove.1.tgz'),('signing','expo-code-signing-certificates-0.0.6-grove.1.tgz')]:
 provenance[name]['forkTarball']=file;provenance[name]['forkTarballSha256']=hashlib.sha256((vendor/file).read_bytes()).hexdigest()
write(vendor/'provenance.json',json.dumps(provenance,indent=2)+'\n')
write(vendor/'README.md',notice+'\nSee provenance.json and expo-cli-native-crypto.patch. The certificate port source is in code-signing-certificates/.\n')
print(json.dumps(provenance,indent=2))
