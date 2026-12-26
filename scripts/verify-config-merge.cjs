'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{createRequire}=require('node:module');
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
module.exports=({root,lock})=>{
 const receipt=JSON.parse(fs.readFileSync(path.join(root,'vendor/config-merge-provenance.json'),'utf8'));
 if(hash(fs.readFileSync(path.join(root,'vendor/grove-config-merge-1.0.1.tgz')))!==receipt.tarballSha256)throw Error('Config merge tarball changed; review required.');
 const locations=Object.keys(lock.packages).filter(p=>p.endsWith('/deepmerge'));
 if(locations.length!==1||locations[0]!=='node_modules/deepmerge')throw Error('Config merge layout changed; inspect every consumer.');
 const installed=path.join(root,'node_modules/deepmerge'),meta=JSON.parse(fs.readFileSync(path.join(installed,'package.json'),'utf8'));
 if(meta.name!=='@grove/config-merge'||meta.version!=='1.0.1')throw Error('Vulnerable or unknown config merge implementation installed.');
 for(const [file,expected] of Object.entries(receipt.files)){
  if(hash(fs.readFileSync(path.join(installed,file)))!==expected||hash(fs.readFileSync(path.join(root,'vendor/config-merge',file)))!==expected)throw Error('Unreviewed config merge file: '+file);
 }
 for(const [location,info] of Object.entries(lock.packages)){
  if(!location||!info.dependencies?.deepmerge)continue;
  const consumer=createRequire(path.join(root,location,'package.json'));
  if(fs.realpathSync(consumer.resolve('deepmerge'))!==fs.realpathSync(path.join(installed,'index.cjs')))throw Error('Config merge resolution bypass in '+location);
 }
};
