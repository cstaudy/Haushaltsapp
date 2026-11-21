import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {checkBuildReadiness} from './buildPreflight.mjs';

function fixture({lock=false,ios=false}={}){
 const root=mkdtempSync(join(tmpdir(),'haushalts-preflight-'));
 writeFileSync(join(root,'package.json'),JSON.stringify({name:'haushaltsapp-start',version:'0.1.0',dependencies:{expo:'~54.0.0'}}));
 writeFileSync(join(root,'app.json'),JSON.stringify({expo:{slug:'haushaltsplaner',android:{package:'app.haushalt.planer'},ios:ios?{bundleIdentifier:'app.haushalt.planer'}:{}}}));
 writeFileSync(join(root,'eas.json'),JSON.stringify({build:{preview:{distribution:'internal',android:{buildType:'apk'}},'iphone-test':{distribution:ios?'internal':'store'}}}));
 if(lock)writeFileSync(join(root,'package-lock.json'),JSON.stringify({name:'haushaltsapp-start',version:'0.1.0',lockfileVersion:3,packages:{'':{name:'haushaltsapp-start',version:'0.1.0',dependencies:{expo:'~54.0.0'}},'node_modules/expo':{version:'54.0.1'}}}));
 return root;
}
test('missing lockfile and incomplete iOS configuration block release readiness',()=>{
 const root=fixture();
 try{
  const result=checkBuildReadiness(root);
  assert.equal(result.ready,false);
  assert.deepEqual(result.findings.filter(x=>x.status==='BLOCKED').map(x=>x.id),['lockfile','ios-bundle-id','ios-internal']);
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('complete synthetic configuration passes source-level preflight',()=>{
 const root=fixture({lock:true,ios:true});
 try{
  const result=checkBuildReadiness(root);
  assert.equal(result.ready,true);
  assert.equal(result.findings.length,6);
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('invalid configuration is blocked without throwing',()=>{
 const root=fixture();
 try{
  writeFileSync(join(root,'eas.json'),'{invalid');
  const result=checkBuildReadiness(root);
  assert.equal(result.ready,false);
  assert.equal(result.findings[0].id,'config');
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('empty or outdated lockfiles cannot falsely pass',()=>{
 const root=fixture({lock:true,ios:true});
 try{
  writeFileSync(join(root,'package-lock.json'),'{}');
  assert.equal(checkBuildReadiness(root).findings[0].status,'BLOCKED');
  writeFileSync(join(root,'package-lock.json'),JSON.stringify({lockfileVersion:3,packages:{'':{name:'haushaltsapp-start',version:'0.1.0',dependencies:{expo:'~53.0.0'}}}}));
  assert.equal(checkBuildReadiness(root).findings[0].status,'BLOCKED');
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('Android gate is independent of unfinished iPhone configuration',()=>{
 const root=fixture({lock:true,ios:false});
 try{
  const android=checkBuildReadiness(root,{platform:'android'});
  assert.equal(android.ready,true);
  assert.deepEqual(android.findings.map(x=>x.id),['lockfile','expo','android-package','android-preview-apk']);
  assert.equal(checkBuildReadiness(root,{platform:'ios'}).ready,false);
  assert.equal(checkBuildReadiness(root).ready,false);
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('Android remains blocked without a valid lockfile',()=>{
 const root=fixture({lock:false,ios:true});
 try{
  const android=checkBuildReadiness(root,{platform:'android'});
  assert.equal(android.ready,false);
  assert.deepEqual(android.findings.filter(x=>x.status==='BLOCKED').map(x=>x.id),['lockfile']);
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('unknown platform cannot silently pass',()=>{
 const root=fixture({lock:true,ios:true});
 try{assert.throws(()=>checkBuildReadiness(root,{platform:'windows'}),RangeError);}
 finally{rmSync(root,{recursive:true,force:true});}
});

test('lockfile dependency order does not affect readiness',()=>{
 const root=fixture({lock:true,ios:true});
 try{
  const pkg=JSON.parse(readFileSync(join(root,'package.json'),'utf8'));
  pkg.dependencies={react:'19.1.0',expo:'~54.0.0'};
  writeFileSync(join(root,'package.json'),JSON.stringify(pkg));
  const lock=JSON.parse(readFileSync(join(root,'package-lock.json'),'utf8'));
  lock.packages[''].dependencies={expo:'~54.0.0',react:'19.1.0'};
  lock.packages['node_modules/react']={version:'19.1.0'};
  writeFileSync(join(root,'package-lock.json'),JSON.stringify(lock));
  assert.equal(checkBuildReadiness(root).findings[0].status,'PASS');
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('stale development dependencies block lockfile readiness',()=>{
 const root=fixture({lock:true,ios:true});
 try{
  const pkg=JSON.parse(readFileSync(join(root,'package.json'),'utf8'));
  pkg.devDependencies={typescript:'~5.9.0'};
  writeFileSync(join(root,'package.json'),JSON.stringify(pkg));
  assert.equal(checkBuildReadiness(root).findings[0].status,'BLOCKED');
  const lock=JSON.parse(readFileSync(join(root,'package-lock.json'),'utf8'));
  lock.packages[''].devDependencies={typescript:'~5.9.0'};
  lock.packages['node_modules/typescript']={version:'5.9.1'};
  writeFileSync(join(root,'package-lock.json'),JSON.stringify(lock));
  assert.equal(checkBuildReadiness(root).findings[0].status,'PASS');
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('invalid npm shrinkwrap blocks even when package-lock is valid',()=>{
 const root=fixture({lock:true,ios:true});
 try{
  writeFileSync(join(root,'npm-shrinkwrap.json'),'{broken');
  assert.equal(checkBuildReadiness(root).findings[0].status,'BLOCKED');
  rmSync(join(root,'npm-shrinkwrap.json'));
  assert.equal(checkBuildReadiness(root).findings[0].status,'PASS');
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('shrinkwrap precedence rejects stale dependencies despite valid package-lock',()=>{
 const root=fixture({lock:true,ios:true});
 try{
  const lock=JSON.parse(readFileSync(join(root,'package-lock.json'),'utf8'));
  lock.packages[''].dependencies.expo='~53.0.0';
  writeFileSync(join(root,'npm-shrinkwrap.json'),JSON.stringify(lock));
  assert.equal(checkBuildReadiness(root,{platform:'android'}).findings[0].status,'BLOCKED');
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('null or array configurations are blocked without crashing',()=>{
 const root=fixture({lock:true,ios:true});
 try{
  for(const [file,value] of [['package.json','null'],['app.json','{"expo":null}'],['eas.json','[]']]){
   const original=readFileSync(join(root,file),'utf8');
   writeFileSync(join(root,file),value);
   const result=checkBuildReadiness(root,{platform:'android'});
   assert.equal(result.ready,false);
   assert.equal(result.findings[0].id,'config');
   writeFileSync(join(root,file),original);
  }
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('root-only lockfile cannot masquerade as resolved install',()=>{
 const root=fixture({lock:true,ios:true});
 try{
  const lock=JSON.parse(readFileSync(join(root,'package-lock.json'),'utf8'));
  delete lock.packages['node_modules/expo'];
  writeFileSync(join(root,'package-lock.json'),JSON.stringify(lock));
  assert.equal(checkBuildReadiness(root,{platform:'android'}).findings[0].status,'BLOCKED');
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('stale top-level lock metadata blocks even when root package entry matches',()=>{
 const root=fixture({lock:true,ios:true});
 try{
  const path=join(root,'package-lock.json');
  const lock=JSON.parse(readFileSync(path,'utf8'));
  lock.version='0.0.1';
  writeFileSync(path,JSON.stringify(lock));
  assert.equal(checkBuildReadiness(root,{platform:'android'}).findings[0].status,'BLOCKED');
  lock.version='0.1.0';
  lock.name='another-app';
  writeFileSync(path,JSON.stringify(lock));
  assert.equal(checkBuildReadiness(root,{platform:'android'}).findings[0].status,'BLOCKED');
  lock.name='haushaltsapp-start';
  writeFileSync(path,JSON.stringify(lock));
  assert.equal(checkBuildReadiness(root,{platform:'android'}).findings[0].status,'PASS');
 }finally{rmSync(root,{recursive:true,force:true});}
});
