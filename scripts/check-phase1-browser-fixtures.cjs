'use strict';
// Read-only Render preflight: make sure isolated Phase 1 browser fixtures can load.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const base=path.resolve(__dirname,'../public-demo');
const pages=[
 'backup-v4-journal-manual.html',
 'backup-v4-binary-staging-manual.html',
 'backup-v4-crash-recovery-manual.html',
 'backup-v4-web-locks-two-tabs-manual.html'
];
for(const name of pages){
 const file=path.join(base,'tests',name);
 const html=fs.readFileSync(file,'utf8');
 const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
 assert.ok(scripts.length,name+': missing scripts');
 let external=0,inline=0;
 for(const [,attributes,body] of scripts){
  const src=attributes.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
  if(src){
   const value=src[1];
   assert.ok(/^\.\.\/[a-z0-9-]+\.js$/i.test(value),name+': unsafe script URL '+value);
   const resolved=path.resolve(base,'tests',value);
   assert.equal(path.dirname(resolved),base,name+': script outside public-demo');
   const js=fs.readFileSync(resolved,'utf8');
   new vm.Script(js,{filename:resolved});
   external++;
  }else if(body.trim()){
   new vm.Script(body,{filename:file+':inline'});
   inline++;
  }
 }
 assert.ok(external>0&&inline>0,name+': expected external modules and inline test code');
 console.log(name+': '+external+' external scripts and '+inline+' inline scripts verified');
}
console.log('Phase 1 browser fixture preflight passed (static only; no browser execution).');
