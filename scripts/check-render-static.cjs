'use strict';
// Verify both Render static publish directories before deployment.
// Read-only filesystem checks: no credentials, network calls or application data.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
for(const dir of ['public-demo','docs/demo']){
 const base=path.join(root,dir);
 const file=relative=>{
  assert.ok(!relative.includes('..')&&!path.isAbsolute(relative),'Unsafe static asset path: '+relative);
  const target=path.join(base,relative.replace(/^\.\//,''));
  assert.ok(fs.statSync(target).isFile(),dir+': missing '+relative);
 };
 for(const required of ['index.html','manifest.webmanifest','icon.svg'])file(required);
 const manifest=JSON.parse(fs.readFileSync(path.join(base,'manifest.webmanifest'),'utf8'));
 assert.equal(manifest.start_url,'./index.html',dir+': manifest start URL');
 assert.equal(manifest.scope,'./',dir+': manifest scope');
 assert.ok(Array.isArray(manifest.icons)&&manifest.icons.length,dir+': missing icons');
 for(const icon of manifest.icons)file(icon.src);
 const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
 assert.match(html,/rel="manifest" href="\.\/manifest\.webmanifest"/,dir+': missing manifest link');
 for(const match of html.matchAll(/<script\b[^>]*\bsrc=["'](\.\/[^"'?#]+)["']/g))file(match[1]);
 if(fs.existsSync(path.join(base,'service-worker.js'))){
  const sw=fs.readFileSync(path.join(base,'service-worker.js'),'utf8');
  const shell=sw.match(/const SHELL\s*=\s*(\[[^;]+\]);/);
  if(shell){
   const assets=JSON.parse(shell[1].replace(/'/g,'"'));
   for(const asset of assets){if(asset!=='./')file(asset);}
  }
 }
 console.log(dir+': static assets verified');
}
